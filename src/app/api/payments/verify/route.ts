import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { forbidden, route } from "@/server/api";
import { db, payments } from "@/server/db";
import { verifyAndConfirmPayment } from "@/server/services/payments";

/** Razorpay Checkout callback: signature verified server side, then the payment is marked paid (idempotent with the webhook). */
export const POST = route(
  {
    auth: "student",
    body: z.object({ orderId: z.string().min(3).max(100), paymentId: z.string().min(3).max(100), signature: z.string().min(8).max(200) }),
    rateLimit: { key: "pay-verify", limit: 30, windowSec: 600 },
  },
  async ({ student, body }) => {
    const [own] = await db.select({ id: payments.id }).from(payments).where(and(eq(payments.orderId, body.orderId), eq(payments.studentId, student.studentId))).limit(1);
    if (!own) throw forbidden("This payment does not belong to your account");
    const { payment, alreadyPaid } = await verifyAndConfirmPayment(body);
    return { status: payment.status, receiptNo: payment.receiptNo, txnId: payment.txnId, alreadyPaid };
  },
);
