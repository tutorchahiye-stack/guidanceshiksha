import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { sites } from "../db/schema";
import { SITE_KEYS, type SiteKey } from "../db/enums";
import { env } from "../env";

export type SiteRow = typeof sites.$inferSelect;

const TTL_MS = 60_000;
let cache: { at: number; rows: SiteRow[] } | null = null;

/** All sites (cached 60s per instance; sites change almost never). */
export async function listSites(force = false): Promise<SiteRow[]> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  const rows = await db.select().from(sites).orderBy(sites.key);
  cache = { at: Date.now(), rows };
  return rows;
}
export const clearSiteCache = (): void => { cache = null; };

export async function getSiteByKey(key: string): Promise<SiteRow | null> {
  return (await listSites()).find((s) => s.key === key) ?? null;
}
export async function getSiteById(id: string): Promise<SiteRow | null> {
  return (await listSites()).find((s) => s.id === id) ?? null;
}
export async function requireSiteByKey(key: SiteKey): Promise<SiteRow> {
  const s = await getSiteByKey(key);
  if (!s) throw new Error(`Site "${key}" not found. Run npm run db:seed.`);
  return s;
}

export const isSiteKey = (v: unknown): v is SiteKey => typeof v === "string" && (SITE_KEYS as readonly string[]).includes(v);

/** Host -> site key, same rule as src/middleware.ts. */
export const HOST_TO_SITE: Record<string, SiteKey> = { "guidanceshiksha.com": "guidance", "guidanceshiksha.in": "guidance", "jeescholarship.com": "jee", "cuetscholarship.com": "cuet", "jee.guidanceshiksha.in": "jee", "cuet.guidanceshiksha.in": "cuet" };

/** Hosts that are trusted to pick a site via x-site / ?site= (everything except the three production hosts). */
export function siteKeyFromRequest(req: Request): SiteKey {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase().replace(/^www\./, "").split(":")[0];
  const byHost = HOST_TO_SITE[host];
  if (byHost) return byHost; // production hosts can never be overridden by headers/query
  const header = req.headers.get("x-site");
  if (isSiteKey(header)) return header; // set (and overwritten) by src/middleware.ts
  const q = new URL(req.url).searchParams.get("site");
  if (isSiteKey(q)) return q;
  return isSiteKey(env.defaultSite) ? env.defaultSite : "guidance";
}

export async function resolveSite(req: Request): Promise<SiteRow> {
  const key = siteKeyFromRequest(req);
  const s = await getSiteByKey(key);
  if (!s || !s.isActive) throw new Error(`Site "${key}" is not configured`);
  return s;
}

/** Direct (uncached) lookup, used by seed/admin edits. */
export async function fetchSite(key: string): Promise<SiteRow | null> {
  const [s] = await db.select().from(sites).where(eq(sites.key, key)).limit(1);
  return s ?? null;
}
