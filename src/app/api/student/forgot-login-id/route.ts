import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { assertRateLimit, notFound, route } from "@/server/api";
import { db, students } from "@/server/db";

const mask = (e: string) => e.replace(/^(.).*(@.*)$/, (_m, a: string, b: string) => a + "***" + b);

/** Returns the masked login id (email) registered for a mobile number. Strictly rate limited. */
export const POST = route(
  { body: z.object({ mobile: z.string().regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number") }), rateLimit: { key: "student-forgot-id", limit: 5, windowSec: 3600, failClosed: true } },
  async ({ body }) => {
    await assertRateLimit(`forgot-id:${body.mobile}`, { limit: 3, windowSec: 3600, failClosed: true }); // per number, so one number cannot be probed from many IPs
    const [s] = await db.select({ email: students.email }).from(students).where(and(eq(students.mobile, body.mobile), isNull(students.deletedAt))).limit(1);
    if (!s?.email) throw notFound("No candidate found with this mobile number.");
    return { loginId: mask(s.email) };
  },
);
