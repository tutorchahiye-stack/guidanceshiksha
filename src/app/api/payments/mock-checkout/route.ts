import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { notFound, route } from "@/server/api";
import { applications, db, payments } from "@/server/db";
import { env, isProd } from "@/server/env";
import { getPaymentGateway, mockCheckoutComplete } from "@/server/providers/payments";
import { markPaymentFailed, verifyAndConfirmPayment } from "@/server/services/payments";

/** Dev/staging only: the simulated gateway behind /pay/mock. 404 in production unless PAYMENTS_ALLOW_MOCK=1, and only for the mock gateway. */
function assertMock() {
  if (isProd() && !env.allowMockPayments) throw notFound();
  if (getPaymentGateway().name !== "mock") throw notFound();
}
const orderQuery = z.object({ order: z.string().min(3).max(100) });

export const GET = route({ auth: "student", query: orderQuery }, async ({ student, query }) => {
  assertMock();
  const [p] = await db.select().from(payments).where(and(eq(payments.orderId, query.order), eq(payments.gateway, "mock"), eq(payments.studentId, student.studentId))).limit(1);
  if (!p) throw notFound("Order not found");
  const [a] = p.applicationId ? await db.select({ no: applications.applicationNo }).from(applications).where(eq(applications.id, p.applicationId)).limit(1) : [];
  return { orderId: p.orderId, amountPaise: p.amountPaise, currency: p.currency, status: p.status, applicationNo: a?.no ?? "" };
});

export const POST = route(
  { auth: "student", body: z.object({ orderId: z.string().min(3).max(100), outcome: z.enum(["success", "failure"]) }) },
  async ({ student, body }) => {
    assertMock();
    const [p] = await db.select().from(payments).where(and(eq(payments.orderId, body.orderId), eq(payments.gateway, "mock"), eq(payments.studentId, student.studentId))).limit(1);
    if (!p) throw notFound("Order not found");
    if (p.status === "paid") return { status: "paid", redirect: "/registration#/thanks" };
    if (body.outcome === "failure") {
      await markPaymentFailed(p.orderId, "mock", "Payment cancelled / failed on the test gateway");
      return { status: "failed", redirect: "/registration#/payment" };
    }
    const cb = mockCheckoutComplete(p.orderId);
    const r = await verifyAndConfirmPayment({ orderId: p.orderId, ...cb });
    return { status: r.payment.status, receiptNo: r.payment.receiptNo, redirect: "/registration#/thanks" };
  },
);
