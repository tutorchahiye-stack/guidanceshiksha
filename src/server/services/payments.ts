import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { db } from "../db/client";
import { applications, payments, siteSettings, sites, students } from "../db/schema";
import { nextReceiptNo } from "../db/helpers";
import { getPaymentGateway, type GatewayOrder } from "../providers/payments";
import { badRequest, conflict, notFound } from "../api/errors";
import { getEmailProvider } from "../providers/email";
import { env } from "../env";
import { loadSiteInfo, renderReceiptHtml } from "../pdf/render";
import { getPortalState } from "./student-portal";
import { emitEvent } from "./outbox";
import { ensureDocumentNumbers, invoiceOf, nextInvoiceNo } from "./invoices";

export type PaymentRow = typeof payments.$inferSelect;

/**
 * Start a registration-fee payment for an application. Amount defaults to site_settings.registration_fee_paise
 * (400 when the fee is still "to be announced"). Creates the payment row (status "created") and the gateway order.
 */
export async function createPaymentOrder(input: { applicationId: string; studentId: string; amountPaise?: number; purpose?: string }): Promise<{ payment: PaymentRow; order: GatewayOrder; reused: boolean }> {
  const purpose = input.purpose ?? "registration_fee";
  const [app] = await db.select().from(applications)
    .where(and(eq(applications.id, input.applicationId), eq(applications.studentId, input.studentId), isNull(applications.deletedAt))).limit(1);
  if (!app) throw notFound("Application not found");
  let amount = input.amountPaise;
  if (amount === undefined) {
    const [s] = await db.select({ fee: siteSettings.registrationFeePaise }).from(siteSettings).where(eq(siteSettings.siteId, app.siteId)).limit(1);
    if (!s?.fee) throw badRequest("The registration fee has not been announced yet");
    amount = s.fee;
  }
  if (!Number.isInteger(amount) || amount <= 0) throw badRequest("Invalid amount");
  const gw = getPaymentGateway();
  // Serialise per application: a double click / second tab cannot create two live orders or pay an already-paid application.
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"pay:" + app.id}))`);
    const [already] = await tx.select({ id: payments.id }).from(payments)
      .where(and(eq(payments.applicationId, app.id), eq(payments.status, "paid"), eq(payments.purpose, purpose))).limit(1);
    if (already) throw conflict("Payment already completed for this application");
    // Re-use a still-fresh pending order for the same amount (refresh / retry) instead of piling up orders.
    const [open] = await tx.select().from(payments).where(and(
      eq(payments.applicationId, app.id), eq(payments.status, "pending"), eq(payments.purpose, purpose), eq(payments.gateway, gw.name),
      eq(payments.amountPaise, amount!), gt(payments.createdAt, new Date(Date.now() - 20 * 60_000)),
    )).orderBy(desc(payments.createdAt)).limit(1);
    if (open) {
      return { payment: open, reused: true, order: { gateway: gw.name, orderId: open.orderId, amountPaise: open.amountPaise, currency: open.currency, checkout: { keyId: gw.name === "razorpay" ? env.razorpayKeyId : undefined }, raw: {} } };
    }
    const order = await gw.createOrder({ amountPaise: amount!, receipt: app.applicationNo, notes: { applicationNo: app.applicationNo } });
    const [payment] = await tx.insert(payments).values({
      siteId: app.siteId, applicationId: app.id, studentId: app.studentId, gateway: order.gateway, orderId: order.orderId,
      amountPaise: amount!, currency: order.currency, purpose, status: "pending", raw: { order: order.raw },
    }).returning();
    return { payment, order, reused: false };
  });
}

/**
 * Mark a payment as paid. Idempotent (webhook + client callback can both call it): the first call assigns
 * txn id, paid_at and a receipt number; later calls return the stored row. A "new" or "verified" application
 * advances to "payment_done" (an application with pending documents stays "docs_pending" until the admin verifies it).
 */
export async function markPaymentPaid(orderId: string, gateway: string, paymentId: string, raw: Record<string, unknown> = {}): Promise<{ payment: PaymentRow; alreadyPaid: boolean }> {
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(payments).where(and(eq(payments.gateway, gateway), eq(payments.orderId, orderId))).for("update").limit(1);
    if (!p) throw notFound("Unknown payment order");
    if (p.status === "paid") return { payment: p, alreadyPaid: true };
    // a refunded payment must never flip back to paid (duplicate / late webhook deliveries)
    if (p.status === "refunded") return { payment: p, alreadyPaid: true };
    const [site] = await tx.select().from(sites).where(eq(sites.id, p.siteId)).limit(1);
    const now = new Date();
    const receiptNo = p.receiptNo ?? (await nextReceiptNo(tx, p.siteId, site?.appNoPrefix ?? "RC", now));
    const invoice = invoiceOf(p) ?? (await nextInvoiceNo(tx, p.siteId, site?.key ?? "guidance", now));
    const [payment] = await tx.update(payments).set({
      status: "paid", txnId: paymentId, paidAt: now, receiptNo, failureReason: null, raw: { ...p.raw, confirmation: raw, invoice },
    }).where(eq(payments.id, p.id)).returning();
    if (p.applicationId) {
      await tx.update(applications).set({ status: "payment_done" }).where(and(eq(applications.id, p.applicationId), inArray(applications.status, ["new", "verified"])));
    }
    await emitEvent({ siteId: p.siteId, type: "payment_success", aggregateType: "payment", aggregateId: payment.id, idempotencyKey: `payment_success:${payment.id}`,
      payload: { applicationId: p.applicationId, studentId: p.studentId, amountPaise: payment.amountPaise, receiptNo, invoiceNo: invoice.no, txnId: paymentId, purpose: payment.purpose } }, tx);
    return { payment, alreadyPaid: false };
  });
}

/** Verify the checkout callback signature, then mark paid. Throws 400 on a bad signature. */
export async function verifyAndConfirmPayment(input: { orderId: string; paymentId: string; signature: string }) {
  const gw = getPaymentGateway();
  if (!gw.verifyPayment(input)) throw badRequest("Payment signature verification failed");
  return confirmPaymentAndNotify(input.orderId, gw.name, input.paymentId, { via: "client-callback" });
}

/** markPaymentPaid + (first confirmation only) the confirmation email with the receipt. Email failures never fail the payment. */
export async function confirmPaymentAndNotify(orderId: string, gateway: string, paymentId: string, raw: Record<string, unknown> = {}) {
  const r = await markPaymentPaid(orderId, gateway, paymentId, raw);
  if (!r.alreadyPaid) await sendPaymentConfirmation(r.payment).catch((e) => console.error("[payments] confirmation email failed:", e instanceof Error ? e.message : e));
  return r;
}

export async function sendPaymentConfirmation(p: PaymentRow): Promise<void> {
  if (!p.studentId) return;
  const [student] = await db.select().from(students).where(eq(students.id, p.studentId)).limit(1);
  const [site] = await db.select().from(sites).where(eq(sites.id, p.siteId)).limit(1);
  if (!student?.email || !site) return;
  const state = await getPortalState(student.id, site);
  const info = await loadSiteInfo(site);
  const pv = state.payments.find((x) => x.id === p.id);
  if (!pv) return;
  const link = `${(env.appUrl ?? `https://${site.domain}`).replace(/\/+$/, "")}/registration#/dashboard/fee`;
  const appNo = String(state.app.appNo ?? "");
  await getEmailProvider().send({
    to: student.email,
    subject: `Payment received - Receipt ${p.receiptNo ?? ""} (${site.shortName})`,
    text: `Dear ${student.name},

We have received your registration fee payment.
Application No.: ${appNo}
Receipt No.: ${p.receiptNo}
Transaction Id: ${p.txnId}

View or download your receipt after signing in: ${link}

${site.name}`,
    html: `<p>Dear ${student.name.replace(/[<>&]/g, "")},</p><p>We have received your registration fee payment. Application No. <b>${appNo}</b>, Receipt No. <b>${p.receiptNo}</b>.</p><p><a href="${link}">View / download your receipt</a> (sign in required).</p><hr>${renderReceiptHtml(info, state, pv)}`,
  });
}

export async function markPaymentFailed(orderId: string, gateway: string, reason?: string): Promise<void> {
  await db.update(payments).set({ status: "failed", failureReason: reason ?? null })
    .where(and(eq(payments.gateway, gateway), eq(payments.orderId, orderId), eq(payments.status, "pending")));
}

/** Admin "resend receipt": makes sure numbers exist, then re-sends the confirmation e-mail (with receipt) to the student. */
export async function resendPaymentReceipt(paymentId: string): Promise<void> {
  const p = await ensureDocumentNumbers(paymentId);
  if (!p || p.status !== "paid") throw conflict("Only paid payments have a receipt");
  const [student] = p.studentId ? await db.select({ email: students.email }).from(students).where(eq(students.id, p.studentId)).limit(1) : [];
  if (!student?.email) throw badRequest("This student has no email address on file");
  await sendPaymentConfirmation(p);
}
