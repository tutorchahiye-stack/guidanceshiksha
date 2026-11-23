import { z } from "zod";
import { route } from "../../_lib/deps";
import { createPasswordReset } from "@/server/auth/reset";
import { getEmailProvider } from "@/server/providers/email";
import { isProd } from "@/server/env";
import { trustedOrigin } from "@/server/auth/csrf";

/** Always answers the same way (no account enumeration). In dev the reset link is also returned as devResetUrl. */
export const POST = route(
  { body: z.object({ email: z.string().trim().email().max(200) }), rateLimit: { key: "admin-forgot", limit: 10, windowSec: 3600, failClosed: true } },
  async ({ body, ip, req }) => {
    const r = await createPasswordReset("admin", body.email, ip);
    let devResetUrl: string | undefined;
    if (r?.email) {
      const origin = trustedOrigin(req);
      const link = `${origin}/admin/reset-password?token=${encodeURIComponent(r.token)}`;
      if (!isProd()) devResetUrl = link;
      await getEmailProvider().send({
        to: r.email, subject: "Reset your admin password",
        text: `Use this link within 30 minutes to set a new password:\n${link}\n\nIf you did not ask for this, ignore this email.`,
        html: `<p>Use this link within 30 minutes to set a new password:</p><p><a href="${link}">${link}</a></p><p>If you did not ask for this, ignore this email.</p>`,
      }).catch((e) => console.error("[admin forgot] email failed:", e instanceof Error ? e.message : e));
    }
    return { sent: true, message: "If that account exists, a reset link has been sent.", ...(devResetUrl ? { devResetUrl } : {}) };
  },
);
