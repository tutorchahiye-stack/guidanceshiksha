import { and, eq, inArray } from "drizzle-orm";
import { audit, notFound, route } from "../../../_lib/deps";
import { assertRowAccess, idParams } from "../../../_lib/util";
import { payments } from "@/server/db/schema";
import { db } from "@/server/db";
import { resendPaymentReceipt } from "@/server/services/payments";

/** Re-send the payment confirmation / receipt e-mail to the student. */
export const POST = route({ auth: "admin", permission: { feature: "payments", action: "edit" }, params: idParams }, async ({ params, sites, admin, ip, requestId }) => {
  const [p] = await db.select().from(payments).where(and(eq(payments.id, params.id), inArray(payments.siteId, sites))).limit(1);
  if (!p) throw notFound("Payment not found");
  await assertRowAccess(admin, p.siteId, "payments", "edit");
  await resendPaymentReceipt(p.id);
  await audit({ admin, ip, requestId }, { action: "payment.receipt_resend", entity: "payment", entityId: p.id, siteId: p.siteId });
  return { sent: true };
});
