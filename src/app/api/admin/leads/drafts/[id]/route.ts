import { eq } from "drizzle-orm";
import { audit, notFound, route } from "../../../_lib/deps";
import { assertRowAccess, idParams } from "../../../_lib/util";
import { assertAdminCan } from "@/server/api";
import { db } from "@/server/db";
import { leadDrafts } from "@/server/db/schema";

/** Dismiss an incomplete form (junk / test). The visitor's data is deleted. */
export const DELETE = route({ auth: "admin", permission: { feature: "leads", action: "delete" }, params: idParams }, async ({ params, admin, ip, requestId }) => {
  const [d] = await db.select().from(leadDrafts).where(eq(leadDrafts.id, params.id)).limit(1);
  if (!d) throw notFound("Draft not found");
  assertAdminCan(admin, d.siteId, "leads", "delete", "Draft");
  await assertRowAccess(admin, d.siteId, "leads", "delete");
  await db.delete(leadDrafts).where(eq(leadDrafts.id, d.id));
  await audit({ admin, ip, requestId }, { action: "lead_draft.delete", entity: "lead_draft", entityId: d.id, siteId: d.siteId, before: { name: d.name, mobile: d.mobile, formKey: d.formKey } });
  return { id: d.id, deleted: true };
});
