import { and, eq, isNull } from "drizzle-orm";
import { db, type DbOrTx } from "../db/client";
import { applications, payments, sites } from "../db/schema";
import { APPLICATION_TRANSITIONS, type ApplicationStatus } from "../db/enums";
import { nextApplicationNo } from "../db/helpers";
import { conflict, notFound } from "../api/errors";

export type ApplicationRow = typeof applications.$inferSelect;

/** One live application per student per site: returns the existing one or creates it with the next number in the site's series. */
export async function getOrCreateApplication(siteId: string, studentId: string): Promise<{ application: ApplicationRow; created: boolean }> {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(applications)
      .where(and(eq(applications.siteId, siteId), eq(applications.studentId, studentId), isNull(applications.deletedAt))).limit(1);
    if (existing) return { application: existing, created: false };
    const [site] = await tx.select().from(sites).where(eq(sites.id, siteId)).limit(1);
    if (!site) throw notFound("Site not found");
    const applicationNo = await nextApplicationNo(tx, siteId, site.appNoPrefix);
    const [application] = await tx.insert(applications).values({ siteId, studentId, applicationNo }).returning();
    return { application, created: true };
  });
}

export type StepPatch = { step?: number; data?: Record<string, unknown>; courseChoices?: string[]; collegeChoices?: string[]; submit?: boolean };

/** Save a form step: shallow-merges `data` into step_data and mirrors s10st/s12st into dedicated columns. */
export async function saveApplicationStep(applicationId: string, studentId: string, patch: StepPatch): Promise<ApplicationRow> {
  const [cur] = await db.select().from(applications).where(and(eq(applications.id, applicationId), eq(applications.studentId, studentId), isNull(applications.deletedAt))).limit(1);
  if (!cur) throw notFound("Application not found");
  // Candidates may edit until admin verification / payment locks the application (new, docs_pending are editable; submitting does not lock).
  if (cur.status !== "new" && cur.status !== "docs_pending") throw conflict("Application is locked and can no longer be edited");
  const stepData = { ...cur.stepData, ...(patch.data ?? {}) };
  const str = (v: unknown) => (typeof v === "string" && v ? v : null);
  const [row] = await db.update(applications).set({
    stepData,
    currentStep: patch.step ?? cur.currentStep,
    class10Status: str(stepData.s10st) ?? cur.class10Status,
    class12Status: str(stepData.s12st) ?? cur.class12Status,
    courseChoices: patch.courseChoices ?? cur.courseChoices,
    collegeChoices: patch.collegeChoices ?? cur.collegeChoices,
    submittedAt: patch.submit ? (cur.submittedAt ?? new Date()) : cur.submittedAt,
  }).where(eq(applications.id, applicationId)).returning();
  return row;
}

/**
 * Admin workflow: New -> Docs pending -> Verified -> Payment done -> Admitted | Rejected (see APPLICATION_TRANSITIONS).
 * Moving to "verified" when a successful payment already exists jumps straight to "payment_done".
 * `force` (super admins only, enforce in the route) skips transition validation.
 */
export async function changeApplicationStatus(applicationId: string, to: ApplicationStatus, opts: { force?: boolean; remarks?: string } = {}, d: DbOrTx = db): Promise<{ before: ApplicationRow; after: ApplicationRow }> {
  const [before] = await d.select().from(applications).where(and(eq(applications.id, applicationId), isNull(applications.deletedAt))).limit(1);
  if (!before) throw notFound("Application not found");
  if (!opts.force && !APPLICATION_TRANSITIONS[before.status].includes(to)) throw conflict(`Cannot move an application from "${before.status}" to "${to}"`);
  let target = to;
  if (to === "verified") {
    const [paid] = await d.select({ id: payments.id }).from(payments).where(and(eq(payments.applicationId, applicationId), eq(payments.status, "paid"))).limit(1);
    if (paid) target = "payment_done";
  }
  const now = new Date();
  const [after] = await d.update(applications).set({
    status: target,
    remarks: opts.remarks ?? before.remarks,
    verifiedAt: target === "verified" || target === "payment_done" ? (before.verifiedAt ?? now) : before.verifiedAt,
    admittedAt: target === "admitted" ? now : before.admittedAt,
  }).where(eq(applications.id, applicationId)).returning();
  return { before, after };
}
