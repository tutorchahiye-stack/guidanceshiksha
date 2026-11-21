import { z } from "zod";
import { badRequest, route } from "@/server/api";
import { getEmailProvider } from "@/server/providers/email";
import { loadSiteInfo, renderApplicationHtml, renderReceiptHtml } from "@/server/pdf/render";
import { getPortalState } from "@/server/services/student-portal";

/** "Email Profile" / "Email Receipt": mails the application form or the fee receipt to the candidate's registered email. */
export const POST = route(
  { auth: "student", body: z.object({ kind: z.enum(["profile", "receipt"]) }), rateLimit: { key: "student-email-doc", limit: 8, windowSec: 600 } },
  async ({ student, site, body }) => {
    const st = await getPortalState(student.studentId, site);
    if (!st.user.email) throw badRequest("No email id on your account");
    const info = await loadSiteInfo(site);
    let subject: string, html: string;
    if (body.kind === "receipt") {
      const pay = st.payments.find((p) => p.status === "paid");
      if (!pay) throw badRequest("No payment has been made yet");
      subject = `Fee receipt ${pay.receiptNo ?? ""} - ${site.shortName}`;
      html = renderReceiptHtml(info, st, pay);
    } else {
      subject = `Your application form - ${site.shortName}`;
      html = renderApplicationHtml(info, st);
    }
    await getEmailProvider().send({ to: st.user.email, subject, html, text: `${subject}. Open this email in an HTML-capable client to view the document.` });
    return { sent: true, to: st.user.email.replace(/^(.).*(@.*)$/, "$1***$2") };
  },
);
