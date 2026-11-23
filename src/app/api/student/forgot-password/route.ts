import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { route } from "@/server/api";
import { db, students } from "@/server/db";
import { normalizeEmail, requestStudentPasswordOtp } from "@/server/auth/student";

/** Always answers the same way (no account enumeration); sends the OTP only when email + mobile match one candidate. */
export const POST = route(
  { body: z.object({ email: z.string().trim().min(3).max(120), mobile: z.string().regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number") }), rateLimit: { key: "student-forgot", limit: 10, windowSec: 900, failClosed: true } },
  async ({ body, ip }) => {
    const [s] = await db.select({ id: students.id }).from(students)
      .where(and(eq(students.email, normalizeEmail(body.email)), eq(students.mobile, body.mobile), isNull(students.deletedAt))).limit(1);
    const r = s ? await requestStudentPasswordOtp(body.mobile, ip) : {};
    return { sent: true, resendInSec: 30, ...("devCode" in r && r.devCode ? { devOtp: r.devCode } : {}) };
  },
);
