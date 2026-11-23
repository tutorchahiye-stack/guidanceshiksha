import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "../db/client";
import { rateLimits } from "../db/schema";
import { tooMany } from "./errors";

export type RateLimitOpts = { limit: number; windowSec: number; /** Security-critical endpoints (login, OTP): deny when the limiter store is unreachable instead of allowing. */ failClosed?: boolean };
export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number; count: number };

/**
 * Fixed-window limiter backed by the `rate_limits` table (works across serverless instances).
 * Fails open (and logs) if the database is unavailable so public forms keep working, UNLESS `failClosed` is set
 * (login / OTP / password-reset endpoints): then a store error denies the request (retry in 30 s).
 * Key examples: `login:admin:${ip}`, `otp:${mobile}`, `lead:${siteId}:${ip}`.
 */
export async function rateLimit(key: string, { limit, windowSec, failClosed }: RateLimitOpts): Promise<RateLimitResult> {
  try {
    const exp = sql`now() + make_interval(secs => ${windowSec})`;
    const expired = sql`${rateLimits.expiresAt} < now()`;
    const [row] = await db
      .insert(rateLimits)
      .values({ key, count: 1, expiresAt: sql`${exp}` as unknown as Date })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
          windowStart: sql`case when ${expired} then now() else ${rateLimits.windowStart} end`,
          expiresAt: sql`case when ${expired} then ${exp} else ${rateLimits.expiresAt} end`,
        },
      })
      .returning({ count: rateLimits.count, retry: sql<number>`greatest(1, ceil(extract(epoch from (${rateLimits.expiresAt} - now()))))::int` });
    return { ok: row.count <= limit, remaining: Math.max(0, limit - row.count), retryAfterSec: row.retry, count: row.count };
  } catch (e) {
    console.error(`[rateLimit] failing ${failClosed ? "CLOSED" : "open"}:`, e instanceof Error ? e.message : e);
    return failClosed ? { ok: false, remaining: 0, retryAfterSec: 30, count: limit + 1 } : { ok: true, remaining: limit, retryAfterSec: 0, count: 0 };
  }
}

/** Throws ApiError(429) when over the limit. */
export async function assertRateLimit(key: string, opts: RateLimitOpts): Promise<void> {
  const r = await rateLimit(key, opts);
  if (!r.ok) throw tooMany(r.retryAfterSec);
}

/** Housekeeping (call from a cron): delete expired windows. */
export async function purgeRateLimits(): Promise<void> {
  await db.delete(rateLimits).where(sql`${rateLimits.expiresAt} < now() - interval '1 hour'`);
}

/** Remaining block time (seconds) for a block key, 0 when not blocked. Fails closed when `failClosed`. */
export async function blockedFor(key: string, failClosed = true): Promise<number> {
  try {
    const [r] = await db.select({ s: sql<number>`ceil(extract(epoch from (${rateLimits.expiresAt} - now())))::int` }).from(rateLimits)
      .where(sql`${rateLimits.key} = ${key} and ${rateLimits.expiresAt} > now()`).limit(1);
    return r ? Math.max(1, r.s) : 0;
  } catch (e) {
    console.error("[rateLimit] blockedFor store error:", e instanceof Error ? e.message : e);
    return failClosed ? 30 : 0;
  }
}

/** Start (or extend) a block of `sec` seconds on `key`. */
export async function setBlock(key: string, sec: number): Promise<void> {
  const exp = sql`now() + make_interval(secs => ${sec})`;
  await db.insert(rateLimits).values({ key, count: 1, expiresAt: sql`${exp}` as unknown as Date })
    .onConflictDoUpdate({ target: rateLimits.key, set: { count: 1, windowStart: sql`now()`, expiresAt: sql`${exp}` } });
}

/** Forget a counter (e.g. after a successful login). Never throws. */
export async function resetKey(key: string): Promise<void> {
  await db.delete(rateLimits).where(eq(rateLimits.key, key)).catch(() => undefined);
}
