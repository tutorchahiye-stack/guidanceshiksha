/**
 * Admin authentication: email + password (scrypt) -> JWT in httpOnly cookie `admin_session`.
 * Lockout: 5 wrong passwords => account locked 15 min. Plus IP rate limit (20 attempts / 15 min).
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "../db/client";
import { adminUsers } from "../db/schema";
import { assertRateLimit } from "../api/ratelimit";
import { ApiError, forbidden, unauthorized } from "../api/errors";
import { buildSession, type AdminSession } from "../rbac";
import { fakeVerify, verifyPassword } from "./password";
import { ADMIN_COOKIE, ADMIN_TTL_SEC, clearSessionCookie, readCookie, type CookieSource, setSessionCookie, signSession, verifySession } from "./session";

export type { AdminSession } from "../rbac";
export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;
const GENERIC = "Invalid email or password";

/** Verify credentials and return the user row. Throws ApiError(401/403/429). Does not set a cookie. */
export async function authenticateAdmin(email: string, password: string, ip = "unknown") {
  await assertRateLimit(`login:admin:${ip}`, { limit: 20, windowSec: 900 });
  const e = email.trim().toLowerCase();
  const [u] = await db.select().from(adminUsers).where(and(eq(adminUsers.email, e), isNull(adminUsers.deletedAt))).limit(1);
  if (!u) { await fakeVerify(); throw unauthorized(GENERIC); }
  if (u.lockedUntil && u.lockedUntil.getTime() > Date.now()) {
    throw new ApiError(429, "RATE_LIMITED", `Account locked. Try again in ${Math.ceil((u.lockedUntil.getTime() - Date.now()) / 60000)} minute(s).`);
  }
  const ok = await verifyPassword(password, u.passwordHash);
  if (!ok) {
    const fails = u.failedAttempts + 1;
    await db.update(adminUsers).set({
      failedAttempts: fails >= MAX_FAILED ? 0 : fails,
      lockedUntil: fails >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60000) : null,
    }).where(eq(adminUsers.id, u.id));
    throw unauthorized(GENERIC);
  }
  if (u.status !== "active") throw forbidden("This account is disabled");
  await db.update(adminUsers).set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(adminUsers.id, u.id));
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
