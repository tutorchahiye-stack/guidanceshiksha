import { z } from "zod";
import { ApiResult, route } from "@/server/api";
import { verifySignupOtp } from "@/server/auth/student";
import { getPortalState, studentCookieHeader } from "@/server/services/student-portal";
import { ensureRegistrationLead } from "@/server/services/leads";

/** Verifies the sign-up OTP, signs the candidate in (httpOnly cookie) and returns the portal state. */
export const POST = route(
  { body: z.object({ mobile: z.string().regex(/^[0-9]{10}$/), code: z.string().regex(/^[0-9]{6}$/, "Enter the 6-digit OTP") }), rateLimit: { key: "student-verify-otp", limit: 30, windowSec: 900, failClosed: true } },
  async ({ body, site, ip }) => {
    const s = await verifySignupOtp(body.mobile, body.code, ip);
    await ensureRegistrationLead(site.id, { name: s.name, mobile: s.mobile, email: s.email });
    return new ApiResult(await getPortalState(s.id, site), { headers: { "Set-Cookie": await studentCookieHeader(s) } });
  },
);
