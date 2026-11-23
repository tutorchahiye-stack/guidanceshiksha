import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { audit, conflict, notFound, route } from "../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../_lib/util";
import { applications, payments, students } from "@/server/db/schema";
import { db } from "@/server/db";
import { ensureDocumentNumbers, invoiceOf } from "@/server/services/invoices";

async function load(id: string, sites: string[]) {
  const [p] = await db.select().from(payments).where(and(eq(payments.id, id), inArray(payments.siteId, sites))).limit(1);
  if (!p) throw notFound("Payment not found");
  return p;
}

export const GET = route({ auth: "admin", permission: { feature: "payments", action: "view" }, params: idParams }, async ({ params, sites }) => {
  const p0 = await load(params.id, sites);
  const p = (await ensureDocumentNumbers(p0.id)) ?? p0; // lazy backfill of receipt / invoice numbers
  const [st] = p.studentId ? await db.select({ id: students.id, name: students.name, mobile: students.mobile, email: students.email }).from(students).where(eq(students.id, p.studentId)).limit(1) : [];
  const [app] = p.applicationId ? await db.select({ id: applications.id, applicationNo: applications.applicationNo, status: applications.status }).from(applications).where(eq(applications.id, p.applicationId)).limit(1) : [];
  const keys = await siteKeyMap();
  // `raw` can carry gateway payloads: expose only refund info
  const refund = (p.raw as Record<string, unknown>).refund ?? null;
  return { ...p, raw: undefined, refund, invoice: invoiceOf(p), siteKey: keys.get(p.siteId) ?? null, student: st ?? null, application: app ?? null };
});

/** Mark a paid payment as refunded (bookkeeping only: the actual gateway refund is done in the gateway dashboard). */
export const PATCH = route(
  { auth: "admin", permission: { feature: "payments", action: "edit" }, params: idParams, body: z.object({ action: z.literal("refund"), reason: z.string().trim().min(3).max(500), reference: z.string().trim().max(120).optional() }) },
  async ({ params, body, sites, admin, ip, requestId }) => {
    const p = await load(params.id, sites);
    await assertRowAccess(admin, p.siteId, "payments", "edit");
    if (p.status !== "paid") throw conflict("Only paid payments can be marked as refunded");
    const [after] = await db.update(payments).set({ status: "refunded", raw: { ...p.raw, refund: { at: new Date().toISOString(), by: admin.email, reason: body.reason, reference: body.reference ?? null } } }).where(eq(payments.id, p.id)).returning();
    await audit({ admin, ip, requestId }, { action: "payment.refund", entity: "payment", entityId: p.id, siteId: p.siteId, before: { status: p.status }, after: { status: after.status, reason: body.reason, amountPaise: p.amountPaise } });
    return { id: after.id, status: after.status };
  },
);
