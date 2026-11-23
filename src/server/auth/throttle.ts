/**
 * Brute-force defence shared by admin login, student login, OTP and password reset. State lives in the Postgres
 * `rate_limits` table (works across serverless instances) and every check here FAILS CLOSED when the store errors.
 *
 *  - Per IP, across ALL accounts: 20 failures / 15 min => that IP is blocked (429 + Retry-After). Each repeat
 *    offence within 24 h doubles the block: 15 min, 30 min, 1 h, ... capped at 24 h.
 *  - Per account (any IP): 5 failures => locked, progressive: 15 min, 30 min, 1 h ... capped at 6 h (see accountLockMinutes).
 *  - Global slow-down: more than 60 failures/min site-wide (distributed attack) adds a delay to every failed response.
 */
import "server-only";
import { ApiError, tooMany } from "../api/errors";
import { blockedFor, rateLimit, resetKey, setBlock } from "../api/ratelimit";
import { audit } from "../api/audit";

export const IP_FAIL_LIMIT = 20;
export const IP_FAIL_WINDOW_SEC = 900;
const BASE_BLOCK_SEC = 900;
const MAX_BLOCK_SEC = 24 * 3600;

/** Throws 429 + Retry-After when this IP is currently blocked for `scope` ("admin" | "student" | "otp" ...). */
export async function assertIpNotBlocked(scope: string, ip: string): Promise<void> {
  const left = await blockedFor(`block:${scope}:${ip}`, true);
  if (left > 0) throw tooMany(left, "Too many failed attempts from your network. Try again later.");
}

/** Count a failed attempt from `ip`. On the 21st failure inside the window the IP is blocked with exponential backoff. */
export async function recordIpFailure(scope: string, ip: string): Promise<void> {
  const r = await rateLimit(`fail:${scope}:${ip}`, { limit: IP_FAIL_LIMIT, windowSec: IP_FAIL_WINDOW_SEC, failClosed: true });
  await globalSlowdown(scope);
  if (r.ok) return;
  const lvl = await rateLimit(`lvl:${scope}:${ip}`, { limit: 1_000_000, windowSec: 24 * 3600, failClosed: true });
  const sec = Math.min(MAX_BLOCK_SEC, BASE_BLOCK_SEC * 2 ** Math.max(0, lvl.count - 1));
  await setBlock(`block:${scope}:${ip}`, sec);
  await resetKey(`fail:${scope}:${ip}`);
  await audit({ admin: null, ip }, { action: "auth.ip_blocked", entity: scope, after: { blockSeconds: sec } });
  throw tooMany(sec, "Too many failed attempts from your network. Try again later.");
}

/** Distributed attack brake: > 60 failures/min across the whole site slows every failed response down (max 3 s). */
async function globalSlowdown(scope: string): Promise<void> {
  const g = await rateLimit(`gfail:${scope}`, { limit: 60, windowSec: 60 });
  if (!g.ok) await new Promise((res) => setTimeout(res, Math.min(3000, 250 + (60 - g.remaining) * 5)));
}

/** Progressive account lock: 15 min, 30 min, 1 h, 2 h ... capped at 6 h, escalating while lockouts repeat within 24 h. */
export async function accountLockMinutes(kind: "admin" | "student", id: string): Promise<number> {
  const r = await rateLimit(`locklvl:${kind}:${id}`, { limit: 1_000_000, windowSec: 24 * 3600, failClosed: true });
  const level = r.count; // 1 for the first lock
  return Math.min(360, 15 * 2 ** Math.max(0, level - 1));
}

/** Audit trail entry for a locked account (visible in admin > Audit). */
export const auditAccountLocked = (kind: "admin" | "student", id: string, ip: string, minutes: number) =>
  audit({ admin: null, ip }, { action: "auth.account_locked", entity: `${kind}_account`, entityId: id, after: { minutes } });

export const lockedError = (minutes: number) => new ApiError(429, "RATE_LIMITED", `Account locked. Try again in ${Math.max(1, Math.ceil(minutes))} minute(s).`, undefined, { "Retry-After": String(Math.ceil(minutes * 60)) });
