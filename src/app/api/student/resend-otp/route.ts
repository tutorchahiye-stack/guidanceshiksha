import { z } from "zod";
import { route } from "@/server/api";
import { resendSignupOtp } from "@/server/auth/student";

export const POST = route(
  { body: z.object({ mobile: z.string().regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number") }), rateLimit: { key: "student-resend-otp", limit: 15, windowSec: 3600, failClosed: true } },
  async ({ body, ip }) => {
    const r = await resendSignupOtp(body.mobile, ip);
    return { resendInSec: 30, ...(r.devCode ? { devOtp: r.devCode } : {}) };
  },
);
