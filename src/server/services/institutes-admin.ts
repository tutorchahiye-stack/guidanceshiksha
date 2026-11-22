import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import { colleges, mediaAssets, type partnerInstitutes } from "../db/schema";
import { assetUrl } from "../content/settings";

const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
export const instituteBase = z.object({
  name: z.string().trim().min(2, "Enter the institute name").max(200),
  city: z.preprocess(blankToNull, z.string().trim().max(80).nullable().optional()),
  url: z.preprocess(blankToNull, z.string().trim().max(600).refine((v) => /^https?:\/\/[^\s]+\.[^\s]+/i.test(v), "Website must start with https://").nullable().optional()),
  logoMediaId: z.preprocess(blankToNull, z.string().uuid().nullable().optional()),
  collegeId: z.preprocess(blankToNull, z.string().uuid().nullable().optional()),
  active: z.boolean().optional(),
});
export const instituteCreate = instituteBase.extend({ shared: z.boolean().optional() });
export const institutePatch = instituteBase.partial();

type Row = typeof partnerInstitutes.$inferSelect;
export async function instituteDto(r: Row) {
  let logo: string | null = null;
  if (r.logoMediaId) {
    const [m] = await db.select({ key: mediaAssets.key }).from(mediaAssets).where(eq(mediaAssets.id, r.logoMediaId)).limit(1);
    if (m) logo = assetUrl(m.key) ?? null;
  }
  logo ??= assetUrl(r.logoKey) ?? r.logoUrl ?? null;
  let collegeName: string | null = null;
  if (r.collegeId) collegeName = (await db.select({ n: colleges.name }).from(colleges).where(eq(colleges.id, r.collegeId)).limit(1))[0]?.n ?? null;
  return { id: r.id, siteId: r.siteId, shared: r.siteId === null, name: r.name, city: r.city, url: r.url, logoMediaId: r.logoMediaId, logoUrl: logo, collegeId: r.collegeId, collegeName, sortOrder: r.sortOrder, active: r.active, updatedAt: r.updatedAt.toISOString() };
}

/** Turns the chosen media asset into the logo columns the public site reads (logo_key + logo_url) and keeps the media link. */
export async function logoColumns(mediaId: string | null | undefined): Promise<Record<string, unknown>> {
  if (mediaId === undefined) return {};
  if (mediaId === null) return { logoMediaId: null, logoKey: null, logoUrl: null };
  const [m] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, mediaId)).limit(1);
  if (!m) return {};
  return { logoMediaId: m.id, logoKey: m.key, logoUrl: assetUrl(m.key) ?? null };
}

export const slugFor = (name: string): string => name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** "Name, City" / "Name - City" / "Name" per line; blank lines and duplicates removed. */
export function parseBulkNames(input: string | string[]): { name: string; city: string | null }[] {
  const lines = Array.isArray(input) ? input : input.split(/\r?\n/);
  const seen = new Set<string>();
  const out: { name: string; city: string | null }[] = [];
  for (const raw of lines) {
    const line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();
    if (line.length < 2) continue;
    const m = /^(.*?)\s*(?:[,|\t]|\s[-–]\s)\s*([A-Za-z][A-Za-z .]{1,40})$/.exec(line);
    const name = (m ? m[1] : line).trim().slice(0, 200);
    const city = m ? m[2].trim() : null;
    const k = name.toLowerCase();
    if (name.length < 2 || seen.has(k)) continue;
    seen.add(k);
    out.push({ name, city });
  }
  return out;
}
