import { z } from "zod";
import { route } from "@/server/api";
import { resetStudentPasswordWithOtp } from "@/server/auth/student";

export const POST = route(
  { body: z.object({ mobile: z.string().regex(/^[0-9]{10}$/), code: z.string().regex(/^[0-9]{6}$/, "Enter the 6-digit OTP"), password: z.string().min(8, "Password must be at least 8 characters").max(128) }), rateLimit: { key: "student-reset", limit: 20, windowSec: 900 } },
  async ({ body }) => {
    await resetStudentPasswordWithOtp(body.mobile, body.code, body.password);
    return { reset: true };
  },
);
