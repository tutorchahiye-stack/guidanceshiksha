/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, asc, desc, eq, isNull, ne, or } from "drizzle-orm";
import { z } from "zod";
import { audit, notFound, route } from "../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../_lib/util";
import { assertAssignable, leadStatusSchema } from "../../_lib/leads";
import { adminUsers, leadNotes, leads } from "@/server/db/schema";
import { db } from "@/server/db";
import { addLeadNote } from "@/server/services/leads";
import { can } from "@/server/rbac";

const load = async (id: string) => {
  const [row] = await db.select().from(leads).where(and(eq(leads.id, id), isNull(leads.deletedAt))).limit(1);
  if (!row) throw notFound("Lead not found");
  return row;
};

/** Detail: lead + activity timeline + possible duplicates (same mobile / linked). */
export const GET = route({ auth: "admin", permission: { feature: "leads", action: "view" }, params: idParams }, async ({ params, sites, admin }) => {
  const lead = await load(params.id);
  if (!sites.includes(lead.siteId)) throw notFound("Lead not found");
  const notes = await db.select({ n: leadNotes, author: adminUsers.name }).from(leadNotes).leftJoin(adminUsers, eq(adminUsers.id, leadNotes.authorId))
    .where(eq(leadNotes.leadId, lead.id)).orderBy(desc(leadNotes.createdAt));
  const dups = await db.select().from(leads).where(and(
    eq(leads.siteId, lead.siteId), isNull(leads.deletedAt), ne(leads.id, lead.id),
    or(eq(leads.mobile, lead.mobile), eq(leads.duplicateOf, lead.id), lead.duplicateOf ? eq(leads.id, lead.duplicateOf) : undefined),
  )).orderBy(asc(leads.createdAt)).limit(20);
  const keys = await siteKeyMap();
  return {
    ...lead, ip: undefined, siteKey: keys.get(lead.siteId) ?? null,
    notes: notes.map((r) => ({ ...r.n, authorName: r.author ?? "System" })),
    duplicates: dups.map((d) => ({ id: d.id, name: d.name, mobile: d.mobile, status: d.status, createdAt: d.createdAt, duplicateOf: d.duplicateOf })),
    canEdit: can(admin, lead.siteId, "leads", "edit"),
  };
});

const patchBody = z.object({
  status: leadStatusSchema.optional(),
  assignedTo: z.string().max(64).nullable().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(200).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  course: z.string().trim().max(120).nullable().optional(),
  message: z.string().trim().max(2000).nullable().optional(),
});

export const PATCH = route({ auth: "admin", permission: { feature: "leads", action: "edit" }, params: idParams, body: patchBody }, async ({ params, body, admin, ip, requestId }) => {
  const before = await load(params.id);
  await assertRowAccess(admin, before.siteId, "leads", "edit");
  const { status, assignedTo, ...rest } = body;
  const set: Record<string, unknown> = { ...rest };
  let assigneeName: string | null = null;
  if (status && status !== before.status) set.status = status;
  if (assignedTo !== undefined && assignedTo !== before.assignedTo) {
    if (assignedTo) assigneeName = (await assertAssignable(assignedTo, before.siteId)).name;
    set.assignedTo = assignedTo;
  }
  const [after] = Object.keys(set).length ? await db.update(leads).set(set).where(eq(leads.id, before.id)).returning() : [before];
  if (set.status) await addLeadNote(before.id, admin.userId, `Status: ${before.status} -> ${status}`, "status", { from: before.status, to: status });
  if ("assignedTo" in set) await addLeadNote(before.id, admin.userId, assignedTo ? `Assigned to ${assigneeName}` : "Unassigned", "assign", { to: assignedTo });
  await audit({ admin, ip, requestId }, { action: "lead.update", entity: "lead", entityId: before.id, siteId: before.siteId, before: { status: before.status, assignedTo: before.assignedTo, name: before.name }, after: { status: after.status, assignedTo: after.assignedTo, name: after.name } });
  return { ...after, ip: undefined };
});

export const DELETE = route({ auth: "admin", permission: { feature: "leads", action: "delete" }, params: idParams }, async ({ params, admin, ip, requestId }) => {
  const before = await load(params.id);
  await assertRowAccess(admin, before.siteId, "leads", "delete");
  await db.update(leads).set({ deletedAt: new Date() }).where(eq(leads.id, before.id));
  await audit({ admin, ip, requestId }, { action: "lead.delete", entity: "lead", entityId: before.id, siteId: before.siteId, before: { name: before.name, mobile: before.mobile } });
  return { id: before.id, deleted: true };
});
