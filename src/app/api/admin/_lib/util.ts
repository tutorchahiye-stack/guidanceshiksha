/** Shared helpers for the admin API routes (site scoping, validation snippets, audit/revalidate glue). */
import { inArray, isNull, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { badRequest, forbidden, notFound } from "@/server/api";
import { can, requirePermission, type AdminSession } from "@/server/rbac";
import type { Action, Feature } from "@/server/db/enums";
import { getSiteById, getSiteByKey, listSites } from "@/server/services/sites";

/** Optional date: "", undefined -> undefined; null -> null; ISO/date strings -> Date. */
export const dateField = z.preprocess(
  (v) => (v === "" || v === undefined ? undefined : v),
  z.union([z.null(), z.coerce.date()]).optional(),
);
export const idParams = z.object({ id: z.string().min(1).max(64) });
export const idList = z.array(z.string().min(1).max(64)).min(1).max(500);

export const slugify = (s: string): string =>
  s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export const isoOrNull = (d: Date | null | undefined): string | null => (d ? d.toISOString() : null);

/** id -> key map for every site (cached). */
export async function siteKeyMap(): Promise<Map<string, string>> {
  return new Map((await listSites()).map((s) => [s.id, s.key]));
}

/** Resolve which site a write targets. `key` = site key/id, "all"/null = shared content (needs permission on every site). */
export async function resolveWriteSite(
  admin: AdminSession, feature: Feature, action: Action, key: string | null | undefined, nullable: boolean,
): Promise<{ id: string | null; key: string | null }> {
  if (key === "all" || key === null) {
    if (!nullable) throw badRequest("Choose a site");
    const all = await listSites();
    if (!all.every((s) => can(admin, s.id, feature, action))) throw forbidden("Posting to all sites needs access to every site");
    return { id: null, key: null };
  }
  if (!key) throw badRequest("Choose a site");
  const s = (await getSiteByKey(key)) ?? (await getSiteById(key));
  if (!s) throw notFound("Unknown site");
  requirePermission(admin, s.id, feature, action);
  return { id: s.id, key: s.key };
}

/** Row-level check for update/delete: null site_id (shared) needs permission on every site. */
export async function assertRowAccess(admin: AdminSession, rowSiteId: string | null, feature: Feature, action: Action): Promise<void> {
  if (rowSiteId) { requirePermission(admin, rowSiteId, feature, action); return; }
  await resolveWriteSite(admin, feature, action, null, true);
}

/** `site_id IN sites` (plus shared NULL rows when `shared`). */
export function siteCond(col: Parameters<typeof inArray>[0], sites: string[], shared = false): SQL | undefined {
  return shared ? or(inArray(col, sites), isNull(col)) : inArray(col, sites);
}

/** Query-string helpers (values from route() query objects may be string | string[]). */
export const qs = (v: unknown): string | undefined => {
  const s = Array.isArray(v) ? v[0] : v;
  return typeof s === "string" && s.trim() ? s.trim() : undefined;
};
export const qDate = (v: unknown, endOfDay = false): Date | undefined => {
  const s = qs(v);
  if (!s) return undefined;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T${endOfDay ? "23:59:59.999" : "00:00:00"}Z` : s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/** Plain-text summary used by the "recent changes" feed. */
export const pickLabel = (o: unknown): string => {
  if (!o || typeof o !== "object") return "";
  const r = o as Record<string, unknown>;
  return String(r.title ?? r.name ?? r.question ?? r.label ?? r.alt ?? r.applicationNo ?? r.status ?? "").slice(0, 120);
};
