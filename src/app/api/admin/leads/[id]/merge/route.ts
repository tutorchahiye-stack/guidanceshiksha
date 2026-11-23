import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, notFound, route } from "../../../_lib/deps";
import { assertRowAccess, idParams } from "../../../_lib/util";
import { assertAdminCan } from "@/server/api";
import { leadNotes, leads } from "@/server/db/schema";
import { db } from "@/server/db";
import { addLeadNote } from "@/server/services/leads";

/** Merge duplicate leads INTO this one: notes move over, duplicates are soft-deleted, fills missing contact fields. */
export const POST = route(
  { auth: "admin", permission: { feature: "leads", action: "edit" }, params: idParams, body: z.object({ mergeIds: z.array(z.string().max(64)).min(1).max(20) }) },
  async ({ params, body, admin, ip, requestId }) => {
    const [primary] = await db.select().from(leads).where(and(eq(leads.id, params.id), isNull(leads.deletedAt))).limit(1);
    if (!primary) throw notFound("Lead not found");
    assertAdminCan(admin, primary.siteId, "leads", "edit", "Lead");
    await assertRowAccess(admin, primary.siteId, "leads", "edit");
    const dups = await db.select().from(leads).where(and(inArray(leads.id, body.mergeIds), ne(leads.id, primary.id), eq(leads.siteId, primary.siteId), isNull(leads.deletedAt)));
    if (!dups.length) throw badRequest("No mergeable duplicates found (must be on the same site)");
    const ids = dups.map((d) => d.id);
    await db.transaction(async (tx) => {
      await tx.update(leadNotes).set({ leadId: primary.id }).where(inArray(leadNotes.leadId, ids));
      await tx.update(leads).set({ duplicateOf: null }).where(inArray(leads.duplicateOf, ids));
      await tx.update(leads).set({ deletedAt: new Date(), duplicateOf: primary.id }).where(inArray(leads.id, ids));
      const fill: Record<string, unknown> = {};
      for (const k of ["email", "city", "course", "message"] as const) if (!primary[k]) { const v = dups.find((d) => d[k])?.[k]; if (v) fill[k] = v; }
      if (Object.keys(fill).length) await tx.update(leads).set(fill).where(eq(leads.id, primary.id));
      await addLeadNote(primary.id, admin.userId, `Merged ${dups.length} duplicate lead(s): ${dups.map((d) => d.name).join(", ")}`, "system", { merged: ids }, tx);
    });
    await audit({ admin, ip, requestId }, { action: "lead.merge", entity: "lead", entityId: primary.id, siteId: primary.siteId, after: { merged: ids } });
    return { id: primary.id, merged: ids.length };
  },
);
