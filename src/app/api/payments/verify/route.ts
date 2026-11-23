import { eq } from "drizzle-orm";
import { z } from "zod";
import { assertStudentOwns, route } from "@/server/api";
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
    // ownership is decided by the SESSION student, never by anything in the body (404 for someone else's order, same as unknown)
    const [own] = await db.select({ id: payments.id, studentId: payments.studentId }).from(payments).where(eq(payments.orderId, body.orderId)).limit(1);
    assertStudentOwns(own, student, "Payment");
    const { payment, alreadyPaid } = await verifyAndConfirmPayment(body);
    return { status: payment.status, receiptNo: payment.receiptNo, txnId: payment.txnId, alreadyPaid };
  },
);
