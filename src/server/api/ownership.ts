/**
 * Per-record ownership checks (OWASP A01 / IDOR). Rule: the owner is ALWAYS taken from the verified session, never from
 * the request body/query/path. A record that belongs to someone else answers 404 (same as "does not exist"), so ids
 * cannot be probed for existence.
 */
import "server-only";
import type { Action, Feature } from "../db/enums";
import { can, type AdminSession } from "../rbac";
import { notFound } from "./errors";

/** Student portal: `row` must exist and belong to the logged-in student. Narrows `row` to non-null. */
export function assertStudentOwns<T extends { studentId: string | null }>(row: T | null | undefined, student: { studentId: string }, what = "Record"): asserts row is T {
  if (!row || !row.studentId || row.studentId !== student.studentId) throw notFound(`${what} not found`);
}

/** Student portal: returns `row` after the ownership check (expression form of assertStudentOwns). */
export function requireStudentOwned<T extends { studentId: string | null }>(row: T | null | undefined, student: { studentId: string }, what = "Record"): T {
  assertStudentOwns(row, student, what);
  return row;
}

/** Admin: the row's site must be inside the admin's permitted scope for feature/action, otherwise 404. */
export function assertAdminCan(admin: AdminSession, siteId: string | null, feature: Feature, action: Action, what = "Record"): void {
  if (!(siteId === null ? admin.isSuperAdmin : can(admin, siteId, feature, action))) throw notFound(`${what} not found`);
}

/** Admin: the row's site must be one of the route's permitted `sites` (ctx.sites). Returns the row. */
export function requireInSites<T extends { siteId: string | null }>(row: T | null | undefined, sites: string[], what = "Record"): T {
  if (!row || !row.siteId || !sites.includes(row.siteId)) throw notFound(`${what} not found`);
  return row;
}
