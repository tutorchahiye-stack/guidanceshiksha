import { and, asc, eq, isNull, max, or } from "drizzle-orm";
import { audit, forbidden, route } from "../_lib/deps";
import { requireSiteFromQuery } from "../_lib/site";
import { resolveWriteSite } from "../_lib/util";
import { partnerInstitutes } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { revalidateContent } from "@/server/content/revalidate";
import { instituteCreate, instituteDto, logoColumns, slugFor } from "@/server/services/institutes-admin";

/** GET ?site=<key>: participating institutes of the site (plus ones shared by all sites) in marquee order. */
export const GET = route({ auth: "admin" }, async ({ site, admin }) => {
  const s = requireSiteFromQuery(site);
  if (!can(admin, s.id, "content", "view")) throw forbidden();
  const rows = await db.select().from(partnerInstitutes).where(and(isNull(partnerInstitutes.deletedAt), or(eq(partnerInstitutes.siteId, s.id), isNull(partnerInstitutes.siteId)))).orderBy(asc(partnerInstitutes.sortOrder), asc(partnerInstitutes.name));
  return { items: await Promise.all(rows.map(instituteDto)) };
});

/** POST ?site=<key> { name, city?, url?, logoMediaId?, collegeId?, active?, shared? } : added at the end of the marquee. */
export const POST = route({ auth: "admin", body: instituteCreate }, async ({ body, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const w = await resolveWriteSite(admin, "content", "create", body.shared ? "all" : s.key, true);
  const [{ m }] = await db.select({ m: max(partnerInstitutes.sortOrder) }).from(partnerInstitutes).where(w.id ? eq(partnerInstitutes.siteId, w.id) : isNull(partnerInstitutes.siteId));
  const [row] = await db.insert(partnerInstitutes).values({
    siteId: w.id, name: body.name, slug: slugFor(body.name), city: body.city ?? null, url: body.url ?? null, collegeId: body.collegeId ?? null, active: body.active ?? true,
    sortOrder: (m ?? 0) + 10, ...(await logoColumns(body.logoMediaId)),
  }).returning();
  await audit({ admin, ip, requestId }, { action: "institute.create", entity: "partner_institute", entityId: row.id, siteId: w.id, after: { name: row.name } });
  revalidateContent("partners", w.key);
  return await instituteDto(row);
});
