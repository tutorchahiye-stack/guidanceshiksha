import { timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { ApiError, purgeRateLimits, route } from "@/server/api";
import { db } from "@/server/db";
import { env } from "@/server/env";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Daily housekeeping (Vercel Cron, see vercel.json): deletes expired rate-limit counters / blocks, OTP codes and password-reset
 * tokens. Auth = `Authorization: Bearer $CRON_SECRET` (no cookie, no origin check). 404 when CRON_SECRET is not configured.
 */
export const GET = route({ csrf: false }, async ({ req }) => {
  const secret = env.cronSecret;
  if (!secret) throw new ApiError(400, "BAD_REQUEST", "Not configured");
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!same(given, secret)) throw new ApiError(401, "UNAUTHORIZED", "Unauthorized");
  await purgeRateLimits();
  await db.execute(sql`delete from otp_codes where expires_at < now() - interval '1 day'`);
  await db.execute(sql`delete from password_reset_tokens where expires_at < now() - interval '1 day'`);
  return { purged: true };
});
