import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { audit, notFound, route } from "../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../_lib/util";
import { assertAssignable } from "../../_lib/leads";
import { adminUsers, applicationDocuments, applications, payments, students } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";

async function load(id: string, sites: string[]) {
  const [a] = await db.select().from(applications).where(and(eq(applications.id, id), isNull(applications.deletedAt))).limit(1);
  if (!a || !sites.includes(a.siteId)) throw notFound("Application not found");
  return a;
}

export const GET = route({ auth: "admin", permission: { feature: "applications", action: "view" }, params: idParams }, async ({ params, sites, admin }) => {
  const a = await load(params.id, sites);
  const [st] = await db.select({ id: students.id, name: students.name, mobile: students.mobile, email: students.email }).from(students).where(eq(students.id, a.studentId)).limit(1);
  const docs = await db.select().from(applicationDocuments).where(and(eq(applicationDocuments.applicationId, a.id), isNull(applicationDocuments.deletedAt))).orderBy(asc(applicationDocuments.createdAt));
  const pays = await db.select({ id: payments.id, amountPaise: payments.amountPaise, status: payments.status, receiptNo: payments.receiptNo, invoiceNo: sql<string | null>`${payments.raw}->'invoice'->>'no'`, txnId: payments.txnId, orderId: payments.orderId, paidAt: payments.paidAt, gateway: payments.gateway, createdAt: payments.createdAt })
    .from(payments).where(eq(payments.applicationId, a.id)).orderBy(desc(payments.createdAt));
  const [assignee] = a.assignedTo ? await db.select({ name: adminUsers.name }).from(adminUsers).where(eq(adminUsers.id, a.assignedTo)).limit(1) : [];
  const keys = await siteKeyMap();
  return {
    ...a, siteKey: keys.get(a.siteId) ?? null, student: st ?? null, assigneeName: assignee?.name ?? null, payments: pays,
    documents: docs.map((d) => ({ id: d.id, type: d.type, fileName: d.fileName, mimeType: d.mimeType, sizeBytes: d.sizeBytes, status: d.status, remarks: d.remarks, verifiedAt: d.verifiedAt, createdAt: d.createdAt })),
    canEdit: can(admin, a.siteId, "applications", "edit"),
  };
});

const scalar = z.union([z.string().max(500), z.number(), z.boolean(), z.null()]);
const patchBody = z.object({
  remarks: z.string().trim().max(2000).nullable().optional(),
  assignedTo: z.string().max(64).nullable().optional(),
  /** Admin-managed fields (e.g. JEE/CUET: examApplicationNo, admitCardUrl, examDate, examCentre, resultStatus, score, rank). Merged into step_data.adminFields. */
  adminFields: z.record(z.string().max(60), scalar).optional(),
});

export const PATCH = route({ auth: "admin", permission: { feature: "applications", action: "edit" }, params: idParams, body: patchBody }, async ({ params, body, sites, admin, ip, requestId }) => {
  const before = await load(params.id, sites);
  await assertRowAccess(admin, before.siteId, "applications", "edit");
  const set: Record<string, unknown> = {};
  if (body.remarks !== undefined) set.remarks = body.remarks;
  if (body.assignedTo !== undefined) { if (body.assignedTo) await assertAssignable(body.assignedTo, before.siteId); set.assignedTo = body.assignedTo; }
  if (body.adminFields) {
    const cur = (before.stepData.adminFields ?? {}) as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...cur, ...body.adminFields };
    for (const [k, v] of Object.entries(merged)) if (v === null || v === "") delete merged[k];
    set.stepData = { ...before.stepData, adminFields: merged };
  }
  const [after] = Object.keys(set).length ? await db.update(applications).set(set).where(eq(applications.id, before.id)).returning() : [before];
  await audit({ admin, ip, requestId }, { action: "application.update", entity: "application", entityId: before.id, siteId: before.siteId, before: { remarks: before.remarks, assignedTo: before.assignedTo, adminFields: before.stepData.adminFields }, after: { remarks: after.remarks, assignedTo: after.assignedTo, adminFields: after.stepData.adminFields } });
  return after;
});
