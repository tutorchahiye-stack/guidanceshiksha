/** Password reset token flow (admins and students). Tokens are random, emailed raw, stored as SHA-256 only. */
import { createHash } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "../db/client";
import { adminUsers, passwordResetTokens, students } from "../db/schema";
import { badRequest } from "../api/errors";
import { assertRateLimit } from "../api/ratelimit";
import { hashPassword, passwordProblem, randomToken } from "./password";

export type ResetSubject = "admin" | "student";
const TTL_MS = 30 * 60 * 1000;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/**
 * Create a reset token for an existing account. Returns null when the account does not exist so callers can
 * respond identically either way (no account enumeration). Email the raw token inside a link, e.g.
 * `${origin}/admin/reset-password?token=...`.
 */
export async function createPasswordReset(kind: ResetSubject, identifier: string, ip = "unknown"): Promise<{ token: string; subjectId: string; email: string | null } | null> {
  await assertRateLimit(`reset:${kind}:${ip}`, { limit: 5, windowSec: 3600, failClosed: true });
  const id = identifier.trim().toLowerCase().slice(0, 200);
  await assertRateLimit(`reset:${kind}:id:${id}`, { limit: 3, windowSec: 3600, failClosed: true }); // one account cannot be mail-bombed from many IPs
  let subject: { id: string; email: string | null } | undefined;
  if (kind === "admin") {
    [subject] = await db.select({ id: adminUsers.id, email: adminUsers.email }).from(adminUsers).where(and(eq(adminUsers.email, id), isNull(adminUsers.deletedAt))).limit(1);
  } else {
    [subject] = await db.select({ id: students.id, email: students.email }).from(students)
      .where(and(isNull(students.deletedAt), id.includes("@") ? eq(students.email, id) : eq(students.mobile, id))).limit(1);
  }
  if (!subject) return null;
  const token = randomToken(32);
  // only the newest link works: invalidate earlier unused ones
  await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(and(eq(passwordResetTokens.subjectType, kind), eq(passwordResetTokens.subjectId, subject.id), isNull(passwordResetTokens.usedAt)));
  await db.insert(passwordResetTokens).values({ subjectType: kind, subjectId: subject.id, tokenHash: sha(token), expiresAt: new Date(Date.now() + TTL_MS) });
  return { token, subjectId: subject.id, email: subject.email };
}

/** Consume a token and set the new password. Revokes all existing sessions (token_version++) and clears lockouts. */
export async function resetPasswordWithToken(kind: ResetSubject, token: string, newPassword: string): Promise<void> {
  const problem = passwordProblem(newPassword, { min: kind === "admin" ? 10 : 8 });
  if (problem) throw badRequest(problem);
  const hash = await hashPassword(newPassword);
  await db.transaction(async (tx) => {
    const [row] = await tx.update(passwordResetTokens).set({ usedAt: new Date() })
      .where(and(eq(passwordResetTokens.tokenHash, sha(token)), eq(passwordResetTokens.subjectType, kind), isNull(passwordResetTokens.usedAt), sql`${passwordResetTokens.expiresAt} > now()`))
      .returning({ subjectId: passwordResetTokens.subjectId });
    if (!row) throw badRequest("This reset link is invalid or has expired");
    const patch = { passwordHash: hash, failedAttempts: 0, lockedUntil: null, tokenVersion: sql`token_version + 1` };
    // the password changed: every other outstanding link for this account dies too
    await tx.update(passwordResetTokens).set({ usedAt: new Date() }).where(and(eq(passwordResetTokens.subjectType, kind), eq(passwordResetTokens.subjectId, row.subjectId), isNull(passwordResetTokens.usedAt)));
    if (kind === "admin") await tx.update(adminUsers).set(patch).where(eq(adminUsers.id, row.subjectId));
    else await tx.update(students).set(patch).where(eq(students.id, row.subjectId));
  });
}
