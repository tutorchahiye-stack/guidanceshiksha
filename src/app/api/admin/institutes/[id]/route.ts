import { and, eq, isNull } from "drizzle-orm";
import { audit, notFound, route } from "../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../_lib/util";
import { partnerInstitutes } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";
import { institutePatch, instituteDto, logoColumns, slugFor } from "@/server/services/institutes-admin";

async function load(id: string) {
  const [row] = await db.select().from(partnerInstitutes).where(and(eq(partnerInstitutes.id, id), isNull(partnerInstitutes.deletedAt))).limit(1);
  if (!row) throw notFound("Institute not found");
  return row;
}
const keyOf = async (siteId: string | null) => (siteId ? (await siteKeyMap()).get(siteId) ?? null : null);

export const PATCH = route({ auth: "admin", params: idParams, body: institutePatch }, async ({ params, body, admin, ip, requestId }) => {
  const row = await load(params.id);
  await assertRowAccess(admin, row.siteId, "content", "edit");
  const set: Record<string, unknown> = { ...(await logoColumns(body.logoMediaId)) };
  if (body.name !== undefined) { set.name = body.name; set.slug = slugFor(body.name); }
  for (const k of ["city", "url", "collegeId", "active"] as const) if (body[k] !== undefined) set[k] = body[k];
  const [after] = await db.update(partnerInstitutes).set(set).where(eq(partnerInstitutes.id, row.id)).returning();
  await audit({ admin, ip, requestId }, { action: "institute.update", entity: "partner_institute", entityId: row.id, siteId: row.siteId, before: { name: row.name, active: row.active, city: row.city, url: row.url }, after: { name: after.name, active: after.active, city: after.city, url: after.url } });
  revalidateContent("partners", await keyOf(row.siteId));
  return await instituteDto(after);
});

export const DELETE = route({ auth: "admin", params: idParams }, async ({ params, admin, ip, requestId }) => {
  const row = await load(params.id);
  await assertRowAccess(admin, row.siteId, "content", "delete");
  await db.update(partnerInstitutes).set({ deletedAt: new Date(), active: false }).where(eq(partnerInstitutes.id, row.id));
  await audit({ admin, ip, requestId }, { action: "institute.delete", entity: "partner_institute", entityId: row.id, siteId: row.siteId, before: { name: row.name } });
  revalidateContent("partners", await keyOf(row.siteId));
  return { deleted: true };
});
