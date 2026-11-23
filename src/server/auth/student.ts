import "server-only";
/**
 * Student authentication (identity shared by all 3 sites): mobile or email + password, with OTP verification
 * of the mobile at sign-up. Cookie `student_session`. Lockout: 5 wrong passwords => locked 15 min.
 */
import { and, eq, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "../db/client";
import { studentSiteProfiles, students } from "../db/schema";
import { ApiError, badRequest, conflict, forbidden, unauthorized } from "../api/errors";
import { assertRateLimit, rateLimit } from "../api/ratelimit";
import { issueOtp, verifyOtp } from "./otp";
import { accountLockMinutes, assertIpNotBlocked, auditAccountLocked, lockedError, recordIpFailure } from "./throttle";
import { fakeVerify, hashPassword, needsRehash, passwordProblem, verifyPassword } from "./password";
import { STUDENT_COOKIE, STUDENT_TTL_SEC, clearSessionCookie, readCookie, type CookieSource, setSessionCookie, signSession, verifySession } from "./session";

export type StudentRow = typeof students.$inferSelect;
export type StudentSession = { studentId: string; name: string; mobile: string; email: string | null; mobileVerified: boolean; emailVerified: boolean };

const MAX_FAILED = 5;
const LOCK_MINUTES = 15; // base; escalates on repeated lockouts (throttle.ts)

/** Normalise an Indian mobile number to 10 digits; null when invalid. */
export function normalizeMobile(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
export const normalizeEmail = (e: string): string => e.trim().toLowerCase();

const toSession = (s: StudentRow): StudentSession => ({
  studentId: s.id, name: s.name, mobile: s.mobile, email: s.email, mobileVerified: !!s.mobileVerifiedAt, emailVerified: !!s.emailVerifiedAt,
});

export type RegisterInput = { name: string; mobile: string; email?: string | null; password: string; siteId: string; profile?: Record<string, unknown> };

/**
 * Step 1 of sign-up: create (or refresh an unverified) student, attach the per-site profile, send mobile OTP.
 * 409 if the mobile/email already belongs to a verified account. Finish with verifySignupOtp().
 */
export async function registerStudent(input: RegisterInput, ip = "unknown"): Promise<{ studentId: string; devCode?: string }> {
  await assertRateLimit(`register:${ip}`, { limit: 10, windowSec: 3600, failClosed: true });
  const mobile = normalizeMobile(input.mobile);
  if (!mobile) throw badRequest("Enter a valid 10-digit mobile number");
  const problem = passwordProblem(input.password, { context: [input.mobile, input.email, input.name] });
  if (problem) throw badRequest(problem);
  const email = input.email ? normalizeEmail(input.email) : null;
  const name = input.name.trim();
  if (!name) throw badRequest("Name is required");

  const clash = await db.select().from(students)
    .where(and(isNull(students.deletedAt), or(eq(students.mobile, mobile), email ? eq(students.email, email) : undefined)));
  const verifiedClash = clash.find((s) => s.mobileVerifiedAt);
  if (verifiedClash) throw conflict(verifiedClash.mobile === mobile ? "This mobile number is already registered. Please log in." : "This email is already registered. Please log in.");
  const passwordHash = await hashPassword(input.password);

  const studentId = await db.transaction(async (tx) => {
    // an unverified earlier attempt with the same mobile is simply refreshed
    const mine = clash.find((s) => s.mobile === mobile);
    let id: string;
    if (mine) {
      await tx.update(students).set({ name, email, passwordHash, tokenVersion: sql`token_version + 1` }).where(eq(students.id, mine.id));
      id = mine.id;
    } else {
      // unverified rows holding the email under a different mobile would violate the unique index
      if (email) await tx.update(students).set({ email: null }).where(and(eq(students.email, email), ne(students.mobile, mobile), isNull(students.mobileVerifiedAt)));
      [{ id }] = await tx.insert(students).values({ name, mobile, email, passwordHash }).returning({ id: students.id });
    }
    await tx.insert(studentSiteProfiles).values({ studentId: id, siteId: input.siteId, profile: input.profile ?? {} })
      .onConflictDoUpdate({ target: [studentSiteProfiles.studentId, studentSiteProfiles.siteId], set: { profile: input.profile ?? {} } });
    return id;
  });
  const otp = await issueOtp({ channel: "mobile", target: mobile, purpose: "signup" }, ip);
  return { studentId, devCode: otp.devCode };
}

/** Step 2: verify the signup OTP; marks the mobile verified. Returns the student (call startStudentSession next). */
export async function verifySignupOtp(mobileInput: string, code: string, ip = "unknown"): Promise<StudentRow> {
  const mobile = normalizeMobile(mobileInput);
  if (!mobile) throw badRequest("Invalid mobile number");
  const ok = await verifyOtp({ channel: "mobile", target: mobile, purpose: "signup" }, code, ip);
  if (!ok) throw badRequest("Invalid or expired code");
  const [s] = await db.update(students).set({ mobileVerifiedAt: new Date() }).where(and(eq(students.mobile, mobile), isNull(students.deletedAt))).returning();
  if (!s) throw badRequest("Account not found");
  return s;
}

/** Re-send the signup OTP (rate limited inside issueOtp). */
export async function resendSignupOtp(mobileInput: string, ip = "unknown"): Promise<{ devCode?: string }> {
  const mobile = normalizeMobile(mobileInput);
  if (!mobile) throw badRequest("Invalid mobile number");
  const [s] = await db.select().from(students).where(and(eq(students.mobile, mobile), isNull(students.deletedAt), isNull(students.mobileVerifiedAt))).limit(1);
  if (!s) return {}; // do not reveal whether the number exists
  return issueOtp({ channel: "mobile", target: mobile, purpose: "signup" }, ip);
}

/** Verify mobile-or-email + password. 403 (details.needsVerification) when the mobile is unverified. Same limits as admin login (see throttle.ts). */
export async function authenticateStudent(identifier: string, password: string, ip = "unknown"): Promise<StudentRow> {
  await assertIpNotBlocked("student", ip);
  await assertRateLimit(`login:student:${ip}`, { limit: 60, windowSec: 900, failClosed: true });
  const id = identifier.trim();
  const mobile = normalizeMobile(id);
  const where = id.includes("@") ? eq(students.email, normalizeEmail(id)) : mobile ? eq(students.mobile, mobile) : undefined;
  const [s] = where ? await db.select().from(students).where(and(where, isNull(students.deletedAt))).limit(1) : [];
  const idKey = id.toLowerCase().slice(0, 120);
  await assertRateLimit(`login:student:id:${idKey}`, { limit: 30, windowSec: 3600, failClosed: true });
  const fail = async (err: Error): Promise<never> => { await recordIpFailure("student", ip); throw err; };
  if (!s) {
    // Same lock behaviour for unknown identifiers: the lock message must not reveal whether an account exists.
    await fakeVerify();
    const r = await rateLimit(`login:student:unknown:${idKey}`, { limit: MAX_FAILED, windowSec: LOCK_MINUTES * 60, failClosed: true });
    if (!r.ok) return fail(lockedError(r.retryAfterSec / 60));
    return fail(unauthorized("Invalid login or password"));
  }
  if (s.lockedUntil && s.lockedUntil.getTime() > Date.now()) {
    await fakeVerify();
    return fail(lockedError((s.lockedUntil.getTime() - Date.now()) / 60000));
  }
  if (!(await verifyPassword(password, s.passwordHash))) {
    const [row] = await db.update(students).set({ failedAttempts: sql`failed_attempts + 1` }).where(eq(students.id, s.id)).returning({ n: students.failedAttempts });
    if (row && row.n >= MAX_FAILED) {
      const minutes = await accountLockMinutes("student", s.id);
      await db.update(students).set({ failedAttempts: 0, lockedUntil: new Date(Date.now() + minutes * 60000) }).where(eq(students.id, s.id));
      await auditAccountLocked("student", s.id, ip, minutes);
    }
    return fail(unauthorized("Invalid login or password"));
  }
  if (s.status !== "active") throw forbidden("This account is blocked. Please contact support.");
  if (!s.mobileVerifiedAt) throw new ApiError(403, "FORBIDDEN", "Please verify your mobile number first", { needsVerification: true, mobile: s.mobile });
  await db.update(students).set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(students.id, s.id));
  if (needsRehash(s.passwordHash)) await db.update(students).set({ passwordHash: await hashPassword(password) }).where(eq(students.id, s.id)).catch(() => {});
  return s;
}

/** Set the `student_session` cookie for a verified student. */
export async function startStudentSession(s: StudentRow): Promise<StudentSession> {
  await setSessionCookie(STUDENT_COOKIE, await signSession({ sub: s.id, kind: "student", tv: s.tokenVersion }, STUDENT_TTL_SEC), STUDENT_TTL_SEC);
  return toSession(s);
}

export async function loginStudent(identifier: string, password: string, ip?: string): Promise<StudentSession> {
  return startStudentSession(await authenticateStudent(identifier, password, ip));
}

export async function logoutStudent(): Promise<void> {
  await clearSessionCookie(STUDENT_COOKIE);
}

export async function studentSessionFromToken(token: string | undefined): Promise<StudentSession | null> {
  const claims = await verifySession(token, "student");
  if (!claims) return null;
  const [s] = await db.select().from(students).where(eq(students.id, claims.sub)).limit(1);
  if (!s || s.deletedAt || s.status !== "active" || !s.mobileVerifiedAt || s.tokenVersion !== claims.tv) return null;
  return toSession(s);
}

export async function getStudentSession(req?: CookieSource): Promise<StudentSession | null> {
  return studentSessionFromToken(await readCookie(STUDENT_COOKIE, req));
}

/** Throws ApiError(401) when not logged in as a student. */
export async function requireStudent(req?: CookieSource): Promise<StudentSession> {
  const s = await getStudentSession(req);
  if (!s) throw unauthorized("Please log in to continue");
  return s;
}

/** Forgot password via mobile OTP: step 1 (always responds the same way). */
export async function requestStudentPasswordOtp(mobileInput: string, ip = "unknown"): Promise<{ devCode?: string }> {
  const mobile = normalizeMobile(mobileInput);
  if (!mobile) throw badRequest("Enter a valid 10-digit mobile number");
  const [s] = await db.select().from(students).where(and(eq(students.mobile, mobile), isNull(students.deletedAt))).limit(1);
  if (!s) return {};
  return issueOtp({ channel: "mobile", target: mobile, purpose: "reset" }, ip);
}

/** Forgot password via mobile OTP: step 2. Revokes existing sessions. */
export async function resetStudentPasswordWithOtp(mobileInput: string, code: string, newPassword: string, ip = "unknown"): Promise<void> {
  const mobile = normalizeMobile(mobileInput);
  const problem = passwordProblem(newPassword);
  if (!mobile) throw badRequest("Invalid mobile number");
  if (problem) throw badRequest(problem);
  if (!(await verifyOtp({ channel: "mobile", target: mobile, purpose: "reset" }, code, ip))) throw badRequest("Invalid or expired code");
  await db.update(students).set({ passwordHash: await hashPassword(newPassword), failedAttempts: 0, lockedUntil: null, tokenVersion: sql`token_version + 1` }).where(eq(students.mobile, mobile));
}
