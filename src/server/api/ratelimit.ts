import { sql } from "drizzle-orm";
import { db } from "../db/client";
import { rateLimits } from "../db/schema";
import { tooMany } from "./errors";

export type RateLimitOpts = { limit: number; windowSec: number };
export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

/**
 * Fixed-window limiter backed by the `rate_limits` table (works across serverless instances).
 * Fails open (and logs) if the database is unavailable so public forms keep working.
 * Key examples: `login:admin:${ip}`, `otp:${mobile}`, `lead:${siteId}:${ip}`.
 */
export async function rateLimit(key: string, { limit, windowSec }: RateLimitOpts): Promise<RateLimitResult> {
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
    return { ok: row.count <= limit, remaining: Math.max(0, limit - row.count), retryAfterSec: row.retry };
  } catch (e) {
    console.error("[rateLimit] failing open:", e instanceof Error ? e.message : e);
    return { ok: true, remaining: limit, retryAfterSec: 0 };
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
