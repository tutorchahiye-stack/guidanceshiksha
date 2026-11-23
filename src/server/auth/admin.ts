import "server-only";
/**
 * Admin authentication: email + password (scrypt) -> JWT in httpOnly cookie `admin_session`.
 * Lockout: 5 wrong passwords => account locked (15 min, doubling on repeats, any IP). Per-IP: 20 failures / 15 min => IP blocked with exponential backoff (see throttle.ts).
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "../db/client";
import { adminUsers } from "../db/schema";
import { assertRateLimit, rateLimit } from "../api/ratelimit";
import { forbidden, unauthorized } from "../api/errors";
import { accountLockMinutes, assertIpNotBlocked, auditAccountLocked, lockedError, recordIpFailure } from "./throttle";
import { buildSession, type AdminSession } from "../rbac";
import { fakeVerify, hashPassword, needsRehash, verifyPassword } from "./password";
import { ADMIN_COOKIE, ADMIN_TTL_SEC, clearSessionCookie, readCookie, type CookieSource, setSessionCookie, signSession, verifySession } from "./session";

export type { AdminSession } from "../rbac";
export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;
const GENERIC = "Invalid email or password";

/** Verify credentials and return the user row. Throws ApiError(401/403/429). Does not set a cookie. */
export async function authenticateAdmin(email: string, password: string, ip = "unknown") {
  // 1) per-IP: blocked IPs (exponential backoff) and a hard cap on attempts; every limiter FAILS CLOSED
  await assertIpNotBlocked("admin", ip);
  await assertRateLimit(`login:admin:${ip}`, { limit: 60, windowSec: 900, failClosed: true });
  const e = email.trim().toLowerCase().slice(0, 200);
  // 2) per-identifier throttle for every email (existing or not) so guesses cannot be spread over many IPs
  await assertRateLimit(`login:admin:email:${e}`, { limit: 30, windowSec: 3600, failClosed: true });
  const fail = async (err: Error): Promise<never> => { await recordIpFailure("admin", ip); throw err; };
  const [u] = await db.select().from(adminUsers).where(and(eq(adminUsers.email, e), isNull(adminUsers.deletedAt))).limit(1);
  if (!u) {
    // Unknown emails get the same 5-failures => "locked" behaviour, so the lock message does not reveal that an account exists.
    await fakeVerify();
    const r = await rateLimit(`login:unknown:${e}`, { limit: MAX_FAILED, windowSec: LOCK_MINUTES * 60, failClosed: true });
    if (!r.ok) return fail(lockedError(r.retryAfterSec / 60));
    return fail(unauthorized(GENERIC));
  }
  if (u.lockedUntil && u.lockedUntil.getTime() > Date.now()) {
    await fakeVerify(); // same timing as a real check: a locked account is indistinguishable from an unknown one
    return fail(lockedError((u.lockedUntil.getTime() - Date.now()) / 60000));
  }
  const ok = await verifyPassword(password, u.passwordHash);
  if (!ok) {
    // atomic increment (parallel guesses cannot slip past the counter); lock after MAX_FAILED, regardless of IP
    const [row] = await db.update(adminUsers).set({ failedAttempts: sql`failed_attempts + 1` }).where(eq(adminUsers.id, u.id)).returning({ n: adminUsers.failedAttempts });
    if (row && row.n >= MAX_FAILED) {
      const minutes = await accountLockMinutes("admin", u.id);
      await db.update(adminUsers).set({ failedAttempts: 0, lockedUntil: new Date(Date.now() + minutes * 60000) }).where(eq(adminUsers.id, u.id));
      await auditAccountLocked("admin", u.id, ip, minutes);
    }
    return fail(unauthorized(GENERIC));
  }
  if (u.status !== "active") throw forbidden("This account is disabled");
  await db.update(adminUsers).set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(adminUsers.id, u.id));
  if (needsRehash(u.passwordHash)) await db.update(adminUsers).set({ passwordHash: await hashPassword(password) }).where(eq(adminUsers.id, u.id)).catch(() => {});
  return u;
}

/** Login: verify credentials, set the cookie, return the session. Use inside a Route Handler. */
export async function loginAdmin(email: string, password: string, ip?: string): Promise<AdminSession> {
  const u = await authenticateAdmin(email, password, ip);
  await setSessionCookie(ADMIN_COOKIE, await signSession({ sub: u.id, kind: "admin", tv: u.tokenVersion }, ADMIN_TTL_SEC), ADMIN_TTL_SEC);
  return buildSession(u);
}

export async function logoutAdmin(): Promise<void> {
  await clearSessionCookie(ADMIN_COOKIE);
}

/** Revoke all sessions of an admin (e.g. after role change or compromise). */
export async function revokeAdminSessions(userId: string): Promise<void> {
  await db.update(adminUsers).set({ tokenVersion: sql`token_version + 1` }).where(eq(adminUsers.id, userId));
}

/** Resolve a session from a raw token (testable without cookies). */
export async function adminSessionFromToken(token: string | undefined): Promise<AdminSession | null> {
  const claims = await verifySession(token, "admin");
  if (!claims) return null;
  const [u] = await db.select().from(adminUsers).where(eq(adminUsers.id, claims.sub)).limit(1);
  if (!u || u.deletedAt || u.status !== "active" || u.tokenVersion !== claims.tv) return null;
  return buildSession(u);
}

/** Current admin session from the cookie, or null. */
export async function getAdminSession(req?: CookieSource): Promise<AdminSession | null> {
  return adminSessionFromToken(await readCookie(ADMIN_COOKIE, req));
}

/** Like getAdminSession but throws ApiError(401). */
export async function requireAdmin(req?: CookieSource): Promise<AdminSession> {
  const s = await getAdminSession(req);
  if (!s) throw unauthorized();
  return s;
}
