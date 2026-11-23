import { and, desc, eq, like, sql } from "drizzle-orm";
import { z } from "zod";
import { audit, route } from "../../_lib/deps";
import { requireSiteFromQuery } from "../../_lib/site";
import { counters } from "@/server/db/schema";
import { db } from "@/server/db";
import { getSeoConfig } from "@/server/content/seo-config";
import { normPath } from "@/lib/seo/redirects";
import type { SiteKey } from "@/server/db/enums";

/** Top missing URLs (counted by the 404 page). Rows that already have a redirect are flagged. */
export const GET = route({ auth: "admin", permission: { feature: "seo", action: "view" } }, async ({ site }) => {
  const s = requireSiteFromQuery(site);
  const rows = await db.select({ name: counters.name, hits: counters.value }).from(counters).where(and(eq(counters.siteId, s.id), like(counters.name, "404:%"))).orderBy(desc(counters.value)).limit(100);
  const cfg = await getSeoConfig(s.key as SiteKey);
  const have = new Set(cfg.redirects.map((r) => r.from));
  return { rows: rows.map((r) => ({ path: r.name.slice(4), hits: r.hits, hasRedirect: have.has(normPath(r.name.slice(4))) })) };
});

/** DELETE ?path=/x clears one row; no path clears the whole log. */
export const DELETE = route({ auth: "admin", permission: { feature: "seo", action: "edit" }, query: z.object({ path: z.string().max(200).optional() }) }, async ({ query, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  await db.delete(counters).where(and(eq(counters.siteId, s.id), query.path ? eq(counters.name, `404:${query.path}`) : sql`${counters.name} like '404:%'`));
  await audit({ admin, ip, requestId }, { action: "seo.404.clear", entity: "site_settings", siteId: s.id, after: { path: query.path ?? "all" } });
  return { ok: true };
});
