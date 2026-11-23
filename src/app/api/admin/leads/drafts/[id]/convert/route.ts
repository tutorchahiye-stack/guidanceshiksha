import { eq } from "drizzle-orm";
import { audit, created, notFound, route } from "../../../../_lib/deps";
import { assertRowAccess, idParams } from "../../../../_lib/util";
import { assertAdminCan } from "@/server/api";
import { db } from "@/server/db";
import { leadDrafts } from "@/server/db/schema";
import { promoteDraft } from "@/server/services/leads";

/** Convert an incomplete form into a lead (status "incomplete"); needs a valid mobile. The draft is linked to the new lead. */
export const POST = route({ auth: "admin", permission: { feature: "leads", action: "create" }, params: idParams }, async ({ params, admin, ip, requestId }) => {
  const [d] = await db.select().from(leadDrafts).where(eq(leadDrafts.id, params.id)).limit(1);
  if (!d) throw notFound("Draft not found");
  assertAdminCan(admin, d.siteId, "leads", "create", "Draft");
  await assertRowAccess(admin, d.siteId, "leads", "create");
  const lead = await promoteDraft(d.id, admin.userId);
  await audit({ admin, ip, requestId }, { action: "lead_draft.convert", entity: "lead", entityId: lead.id, siteId: lead.siteId, after: { draftId: d.id, status: lead.status } });
  return created({ ...lead, ip: undefined });
});
