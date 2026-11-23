import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, created, notFound, route } from "../../../_lib/deps";
import { assertRowAccess, idParams } from "../../../_lib/util";
import { assertAdminCan } from "@/server/api";
import { leads } from "@/server/db/schema";
import { db } from "@/server/db";
import { addLeadNote } from "@/server/services/leads";

/** Add a note, or log a call / WhatsApp contact (kind "call", meta.channel). */
export const POST = route(
  { auth: "admin", permission: { feature: "leads", action: "create" }, params: idParams, body: z.object({ body: z.string().trim().min(1).max(2000), kind: z.enum(["note", "call"]).optional(), channel: z.enum(["call", "whatsapp"]).optional() }) },
  async ({ params, body, admin, ip, requestId }) => {
    const [lead] = await db.select().from(leads).where(and(eq(leads.id, params.id), isNull(leads.deletedAt))).limit(1);
    if (!lead) throw notFound("Lead not found");
    assertAdminCan(admin, lead.siteId, "leads", "create", "Lead");
    await assertRowAccess(admin, lead.siteId, "leads", "create");
    const n = await addLeadNote(lead.id, admin.userId, body.body, body.kind ?? "note", body.channel ? { channel: body.channel } : {});
    await audit({ admin, ip, requestId }, { action: "lead.note", entity: "lead", entityId: lead.id, siteId: lead.siteId, after: { kind: n.kind } });
    return created({ ...n, authorName: admin.name });
  },
);
