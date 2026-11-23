import { z } from "zod";
import { audit, route } from "../../../_lib/deps";
import { DOC_HEADERS, renderPaymentDoc } from "../../../_lib/payment-docs";
import { idParams } from "../../../_lib/util";

/** Printable receipt (HTML; "Print / Save as PDF"). Only for paid / refunded payments. ?print=1 opens the print dialog. */
export const GET = route({ auth: "admin", permission: { feature: "payments", action: "view" }, params: idParams, query: z.object({ print: z.string().optional() }).catchall(z.any()) }, async ({ params, query, sites, admin, ip, requestId }) => {
  const d = await renderPaymentDoc(params.id, sites, "receipt", !!(query as { print?: string }).print);
  await audit({ admin, ip, requestId }, { action: "payment.receipt_view", entity: "payment", entityId: d.paymentId, siteId: d.siteId });
  return new Response(d.html, { headers: DOC_HEADERS });
});
