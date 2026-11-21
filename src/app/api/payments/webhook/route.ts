import { and, eq } from "drizzle-orm";
import { ApiError, badRequest, route, unauthorized } from "@/server/api";
import { db, payments } from "@/server/db";
import { getPaymentGateway } from "@/server/providers/payments";
import { confirmPaymentAndNotify, markPaymentFailed } from "@/server/services/payments";

/**
 * Razorpay webhook (payment.captured / order.paid / payment.failed). No cookie, no origin check: authenticity = HMAC over the RAW body.
 * Idempotent: duplicate deliveries return 200 and never create a second receipt. Unknown orders / amount mismatches are acknowledged and ignored.
 */
export const POST = route({ csrf: false }, async ({ req }) => {
  const raw = await req.text();
  const gw = getPaymentGateway();
  const sig = req.headers.get("x-razorpay-signature") ?? req.headers.get("x-webhook-signature");
  if (!gw.verifyWebhook(raw, sig)) throw unauthorized("Invalid webhook signature");
  let event;
  try { event = gw.parseWebhook(raw); } catch { throw badRequest("Malformed webhook body"); }
  if (!event.orderId || (event.type !== "paid" && event.type !== "failed")) return { ignored: event.type };

  const [p] = await db.select().from(payments).where(and(eq(payments.gateway, gw.name), eq(payments.orderId, event.orderId))).limit(1);
  if (!p) return { ignored: "unknown order" };
  if (event.type === "failed") {
    await markPaymentFailed(event.orderId, gw.name, event.reason);
    return { status: "failed" };
  }
  if (event.amountPaise !== undefined && event.amountPaise !== p.amountPaise) {
    console.error(JSON.stringify({ level: "error", msg: "webhook amount mismatch", orderId: event.orderId, expected: p.amountPaise, got: event.amountPaise }));
    return { ignored: "amount mismatch" };
  }
  if (!event.paymentId) throw new ApiError(400, "BAD_REQUEST", "Missing payment id");
  const r = await confirmPaymentAndNotify(event.orderId, gw.name, event.paymentId, { via: "webhook" });
  return { status: r.payment.status, alreadyPaid: r.alreadyPaid };
});
