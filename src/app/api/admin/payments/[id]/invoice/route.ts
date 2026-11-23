import { z } from "zod";
import { audit, route } from "../../../_lib/deps";
import { DOC_HEADERS, renderPaymentDoc } from "../../../_lib/payment-docs";
import { idParams } from "../../../_lib/util";

/** Printable invoice (assigns the invoice number lazily for older payments). ?print=1 opens the print dialog. */
export const GET = route({ auth: "admin", permission: { feature: "payments", action: "view" }, params: idParams, query: z.object({ print: z.string().optional() }).catchall(z.any()) }, async ({ params, query, sites, admin, ip, requestId }) => {
  const d = await renderPaymentDoc(params.id, sites, "invoice", !!(query as { print?: string }).print);
  await audit({ admin, ip, requestId }, { action: "payment.invoice_view", entity: "payment", entityId: d.paymentId, siteId: d.siteId });
  return new Response(d.html, { headers: DOC_HEADERS });
});
