/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, route } from "../../_lib/deps";
import { assertRowAccess, idList } from "../../_lib/util";
import { assertAssignable, leadStatusSchema } from "../../_lib/leads";
import { leadNotes, leads } from "@/server/db/schema";
import { db } from "@/server/db";
import { requirePermission } from "@/server/rbac";

/** Bulk: set status, assign (or unassign with assignedTo:null), or delete (soft). */
export const POST = route(
  { auth: "admin", permission: { feature: "leads", action: "edit" }, body: z.object({ ids: idList, status: leadStatusSchema.optional(), assignedTo: z.string().max(64).nullable().optional(), delete: z.boolean().optional() }) },
  async ({ body, admin, ip, requestId }) => {
    if (body.delete) requirePermission(admin, "all", "leads", "delete");
    if (!body.delete && body.status === undefined && body.assignedTo === undefined) throw badRequest("Nothing to change");
    const rows = await db.select().from(leads).where(and(inArray(leads.id, body.ids), isNull(leads.deletedAt)));
    for (const r of rows) await assertRowAccess(admin, r.siteId, "leads", body.delete ? "delete" : "edit");
    const ids = rows.map((r) => r.id);
    if (!ids.length) return { affected: 0, requested: body.ids.length };
    if (body.delete) await db.update(leads).set({ deletedAt: new Date() }).where(inArray(leads.id, ids));
    else {
      const set: Record<string, unknown> = {};
      if (body.status) set.status = body.status;
      let name: string | null = null;
      if (body.assignedTo !== undefined) {
        if (body.assignedTo) for (const sid of new Set(rows.map((r) => r.siteId))) name = (await assertAssignable(body.assignedTo, sid)).name;
        set.assignedTo = body.assignedTo;
      }
      await db.update(leads).set(set).where(inArray(leads.id, ids));
      await db.insert(leadNotes).values(rows.map((r) => ({
        leadId: r.id, authorId: admin.userId, kind: (body.status ? "status" : "assign") as "status" | "assign",
        body: body.status ? `Status: ${r.status} -> ${body.status} (bulk)` : body.assignedTo ? `Assigned to ${name} (bulk)` : "Unassigned (bulk)",
        meta: { bulk: true },
      })));
    }
    await audit({ admin, ip, requestId }, { action: body.delete ? "lead.bulk_delete" : "lead.bulk_update", entity: "lead", entityId: ids.join(",").slice(0, 200), after: { count: ids.length, status: body.status, assignedTo: body.assignedTo } });
    return { affected: ids.length, requested: body.ids.length };
  },
);

void eq;
