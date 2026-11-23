/**
 * SEO control centre data, stored per site in site_settings.extra.seoCentre (no extra tables):
 *   defaults  title template, default share image, extra robots rules, JSON-LD switches
 *   pages     per-URL overrides keyed by canonical path ("/about", "/colleges/abc-college", "/exams/cuet")
 *   redirects 301/302 rules (the middleware reads them through /api/redirects, cached for a minute)
 * Reads are cached with the site "settings" tag, so a save + revalidateContent("settings") makes it live.
 */
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { siteSettings } from "../db/schema";
import type { SiteKey } from "../db/enums";
import { cached, orFallback } from "./cache";
import { siteTag } from "./tags";
import { siteIdOf } from "./scope";
import { assetUrl } from "./settings";
import { normPath, normTarget, type RedirectRule } from "@/lib/seo/redirects";

export type PageSeo = { title?: string; description?: string; canonical?: string; ogImage?: string; keywords?: string[]; noindex?: boolean; note?: string; updatedAt?: string };
export const LD_TYPES = ["Organization", "WebSite", "BreadcrumbList", "FAQPage", "Article", "CollegeOrUniversity", "Course", "Event", "ItemList"] as const;
export type LdType = (typeof LD_TYPES)[number];
export type SeoDefaults = {
  /** e.g. "%s | {site}". Empty = built-in rule (adds " | Site name" unless the title already has it). */
  titleTemplate: string;
  ogImage?: string;
  /** Extra "Disallow:" lines for robots.txt (paths). */
  robotsDisallow: string[];
  /** JSON-LD types switched OFF (all on by default). */
  ldOff: LdType[];
};
export type SeoConfig = { defaults: SeoDefaults; pages: Record<string, PageSeo>; redirects: RedirectRule[] };

export const EMPTY_SEO: SeoConfig = { defaults: { titleTemplate: "", robotsDisallow: [], ldOff: [] }, pages: {}, redirects: [] };

export function parseSeoConfig(extra: unknown): SeoConfig {
  const raw = ((extra ?? {}) as Record<string, unknown>).seoCentre as Partial<SeoConfig> | undefined;
  if (!raw || typeof raw !== "object") return EMPTY_SEO;
  const d = (raw.defaults ?? {}) as Partial<SeoDefaults>;
  return {
    defaults: {
      titleTemplate: typeof d.titleTemplate === "string" ? d.titleTemplate : "",
      ogImage: typeof d.ogImage === "string" && d.ogImage ? d.ogImage : undefined,
      robotsDisallow: Array.isArray(d.robotsDisallow) ? d.robotsDisallow.filter((x) => typeof x === "string") : [],
      ldOff: Array.isArray(d.ldOff) ? (d.ldOff.filter((x) => (LD_TYPES as readonly string[]).includes(x as string)) as LdType[]) : [],
    },
    pages: raw.pages && typeof raw.pages === "object" ? (raw.pages as Record<string, PageSeo>) : {},
    redirects: Array.isArray(raw.redirects) ? raw.redirects.filter((r) => r && typeof r.from === "string" && typeof r.to === "string") : [],
  };
}

async function load(key: SiteKey): Promise<SeoConfig | null> {
  const id = await siteIdOf(key);
  const [r] = await db.select({ extra: siteSettings.extra }).from(siteSettings).where(eq(siteSettings.siteId, id)).limit(1);
  return r ? parseSeoConfig(r.extra) : null;
}

/** Cached, never throws (empty config when the DB is unreachable). */
export const getSeoConfig = (key: SiteKey): Promise<SeoConfig> =>
  orFallback("seo-config", () => cached(["seo-config", key], () => load(key), { tags: [siteTag(key, "settings")] }), () => EMPTY_SEO);

/** Override for one path (query/trailing slash ignored). */
export const pageSeoFor = (cfg: SeoConfig, path: string): PageSeo | undefined => cfg.pages[normPath(path)];

export const resolvedOg = (o?: string) => assetUrl(o);

/** Read-modify-write used by the admin API. Returns the saved config. */
export async function updateSeoConfig(key: SiteKey, fn: (c: SeoConfig) => SeoConfig, updatedBy?: string): Promise<{ before: SeoConfig; after: SeoConfig }> {
  const id = await siteIdOf(key);
  const [cur] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, id)).limit(1);
  if (!cur) throw new Error("Site settings have not been created yet. Run the seed first.");
  const before = parseSeoConfig(cur.extra);
  const after = fn(structuredClone(before));
  await db.update(siteSettings).set({ extra: { ...cur.extra, seoCentre: after }, ...(updatedBy ? { updatedBy } : {}) }).where(eq(siteSettings.siteId, id));
  return { before, after };
}

/** Clean one rule from user input. Returns an error message instead of a rule when invalid. */
export function cleanRedirect(r: { from?: string; to?: string; code?: number | string; note?: string; enabled?: boolean }): RedirectRule | string {
  const raw = (r.from ?? "").trim();
  if (!raw.startsWith("/")) return `"${raw}": the old address must start with /`;
  const wild = raw.endsWith("*");
  const base = normPath(wild ? raw.slice(0, -1) : raw);
  const from = wild ? `${base === "/" ? "" : base}/*` : base;
  if (/^\/(admin|api|_next)(\/|$)/i.test(from)) return `"${from}": admin, api and _next paths cannot be redirected`;
  if (!r.to?.trim()) return `${from}: new address is empty`;
  const to = normTarget(r.to);
  if (!/^https?:\/\//i.test(to) && !to.startsWith("/")) return `${from}: new address must start with / or https://`;
  const code = Number(r.code ?? 301);
  if (code !== 301 && code !== 302) return `${from}: code must be 301 (permanent) or 302 (temporary)`;
  return { from, to, code, ...(r.note ? { note: r.note.slice(0, 200) } : {}), ...(r.enabled === false ? { enabled: false } : {}) };
}
