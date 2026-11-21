/** One-time passwords for student mobile/email verification and password reset. Codes are stored HMAC-hashed. */
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { otpCodes } from "../db/schema";
import type { OtpPurpose } from "../db/enums";
import { getAuthSecret } from "../env";
import { assertRateLimit } from "../api/ratelimit";
import { ApiError, tooMany } from "../api/errors";
import { devOtpEcho, getSmsProvider } from "../providers/sms";
import { getEmailProvider } from "../providers/email";

export type OtpChannel = "mobile" | "email";
export type OtpTarget = { channel: OtpChannel; target: string; purpose: OtpPurpose };

export const OTP_TTL_SEC = 10 * 60;
const RESEND_COOLDOWN_SEC = 30;

const hashCode = (t: OtpTarget, code: string) =>
  createHmac("sha256", getAuthSecret()).update(`${t.channel}|${t.target}|${t.purpose}|${code}`).digest("hex");

/**
 * Create + deliver an OTP. Limits: 30s between sends, 5 per hour per target. Previous codes are invalidated.
 * Returns `devCode` ONLY when the mock SMS provider is active outside production.
 */
export async function issueOtp(t: OtpTarget): Promise<{ expiresInSec: number; devCode?: string }> {
  const [last] = await db.select().from(otpCodes)
    .where(and(eq(otpCodes.channel, t.channel), eq(otpCodes.target, t.target), eq(otpCodes.purpose, t.purpose)))
    .orderBy(desc(otpCodes.createdAt)).limit(1);
  if (last) {
    const wait = RESEND_COOLDOWN_SEC - (Date.now() - last.createdAt.getTime()) / 1000;
    if (wait > 0) throw tooMany(Math.ceil(wait), "Please wait before requesting another code");
  }
  await assertRateLimit(`otp:${t.channel}:${t.target}`, { limit: 5, windowSec: 3600 });

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.update(otpCodes).set({ consumedAt: new Date() })
    .where(and(eq(otpCodes.channel, t.channel), eq(otpCodes.target, t.target), eq(otpCodes.purpose, t.purpose), isNull(otpCodes.consumedAt)));
  await db.insert(otpCodes).values({ channel: t.channel, target: t.target, purpose: t.purpose, codeHash: hashCode(t, code), expiresAt: new Date(Date.now() + OTP_TTL_SEC * 1000) });

  if (t.channel === "mobile") await getSmsProvider().sendOtp(t.target, code);
  else await getEmailProvider().send({ to: t.target, subject: "Your verification code", text: `Your verification code is ${code}. It is valid for 10 minutes. Do not share it with anyone.` });
  return { expiresInSec: OTP_TTL_SEC, ...(t.channel === "mobile" && devOtpEcho() ? { devCode: code } : {}) };
}

/** Verify and consume an OTP. Returns false for wrong/expired; throws 429 after too many wrong attempts. */
export async function verifyOtp(t: OtpTarget, code: string): Promise<boolean> {
  const [row] = await db.select().from(otpCodes)
    .where(and(eq(otpCodes.channel, t.channel), eq(otpCodes.target, t.target), eq(otpCodes.purpose, t.purpose), isNull(otpCodes.consumedAt)))
    .orderBy(desc(otpCodes.createdAt)).limit(1);
  if (!row || row.expiresAt.getTime() < Date.now()) return false;
  if (row.attempts >= row.maxAttempts) throw new ApiError(429, "RATE_LIMITED", "Too many wrong attempts. Request a new code.");
  await db.update(otpCodes).set({ attempts: row.attempts + 1 }).where(eq(otpCodes.id, row.id));
  const a = Buffer.from(hashCode(t, code.trim())), b = Buffer.from(row.codeHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  await db.update(otpCodes).set({ consumedAt: new Date() }).where(eq(otpCodes.id, row.id));
  return true;
}
