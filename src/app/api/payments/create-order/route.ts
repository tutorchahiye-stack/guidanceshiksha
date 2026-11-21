import { ApiError, route } from "@/server/api";
import { assertApplicationReady } from "@/server/services/student-portal";
import { getOrCreateApplication } from "@/server/services/applications";
import { createPaymentOrder } from "@/server/services/payments";
import { db, siteSettings, eq } from "@/server/db";

/**
 * Starts the registration-fee payment. The amount ALWAYS comes from site_settings.registration_fee_paise (never from the client).
 * 400 code BAD_REQUEST "fee not configured" when the admin has not set the fee yet. The application must have been submitted (preview confirmed).
 */
export const POST = route({ auth: "student", rateLimit: { key: "pay-create", limit: 15, windowSec: 600 } }, async ({ student, site }) => {
  const [s] = await db.select({ fee: siteSettings.registrationFeePaise }).from(siteSettings).where(eq(siteSettings.siteId, site.id)).limit(1);
  if (!s?.fee) throw new ApiError(400, "BAD_REQUEST", "The registration fee has not been configured yet. Please try again later.", { feeNotConfigured: true });
  const { application } = await getOrCreateApplication(site.id, student.studentId);
  await assertApplicationReady(student.studentId, site);
  const { payment, order } = await createPaymentOrder({ applicationId: application.id, studentId: student.studentId });
  return {
    gateway: order.gateway,
    orderId: order.orderId,
    paymentId: payment.id,
    amountPaise: order.amountPaise,
    currency: order.currency,
    keyId: order.checkout.keyId,
    checkoutUrl: order.gateway === "mock" ? `/pay/mock?order=${encodeURIComponent(order.orderId)}` : undefined,
    name: site.name,
    description: `${site.shortName} registration fee`,
    prefill: { name: student.name, email: student.email ?? "", contact: student.mobile },
  };
});
