/**
 * Candidate portal service: assembles everything the portal UI needs (profile, application, documents, payments, notices),
 * saves application steps with server-side validation, handles document upload/removal and password change.
 */
import { and, desc, eq, isNull, or } from "drizzle-orm";
import { db } from "../db/client";
import { applicationDocuments, applications, notices, payments, siteSettings, studentSiteProfiles, students } from "../db/schema";
import type { SiteKey } from "../db/enums";
import { APPLICATION_STATUS_LABEL } from "../db/enums";
import { badRequest, conflict, notFound, unauthorized } from "../api/errors";
import { hashPassword, passwordProblem, verifyPassword } from "../auth/password";
import { signSession, STUDENT_COOKIE, STUDENT_TTL_SEC, cookieOptions } from "../auth/session";
import { MAX_DOC_BYTES, getStorageProvider, storeApplicationDocument, validateDocument } from "../providers/storage";
import { getOrCreateApplication, saveApplicationStep, type ApplicationRow } from "./applications";
import { DOC_KEY, DOC_TYPE, DOC_TYPES, assertDocumentsComplete, staticCourseOk, stepSchema, validateWholeApplication } from "./application-rules";
import { getDepartmentsScoped } from "../content/catalog";
import { emitEvent } from "./outbox";
import { invoiceOf } from "./invoices";
import { touchRegistrationDraft } from "./leads";
import type { SiteRow } from "./sites";

export type PortalDoc = { id: string; name: string; ok: boolean; url: string; mime: string | null; size: number | null; status: string; remarks: string | null };
export type PortalPayment = {
  id: string; orderId: string; txnId: string | null; amountPaise: number; status: string; receiptNo: string | null;
  paidAt: string | null; gateway: string; purpose: string; failureReason: string | null; createdAt: string; invoiceNo?: string | null;
};
export type PortalNotice = { id: string; title: string; category: string; source: string; url: string; summary: string | null; publishedAt: string };

export type PortalState = {
  user: { name: string; father: string; mother: string; dob: string; gender: string; mobile: string; email: string; mobileVerified: boolean; emailVerified: boolean };
  app: Record<string, unknown>;
  fee: { paise: number | null };
  payments: PortalPayment[];
  notices: PortalNotice[];
};

const fmtDate = (d: Date | null | undefined): string =>
  d ? d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "";
const iso = (d: Date | null | undefined): string | null => (d ? d.toISOString() : null);

// ---- session cookie (set via the response header so route handlers never depend on next/headers) --------
export async function studentCookieHeader(s: { id: string; tokenVersion: number }): Promise<string> {
  const token = await signSession({ sub: s.id, kind: "student", tv: s.tokenVersion }, STUDENT_TTL_SEC);
  const o = cookieOptions(STUDENT_TTL_SEC);
  return `${STUDENT_COOKIE}=${token}; Path=/; Max-Age=${STUDENT_TTL_SEC}; HttpOnly; SameSite=Lax${o.secure ? "; Secure" : ""}`;
}
export function clearStudentCookieHeader(): string {
  const o = cookieOptions(0);
  return `${STUDENT_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${o.secure ? "; Secure" : ""}`;
}

// ---- profile ----------------------------------------------------------------------------------------
async function ensureProfile(studentId: string, siteId: string): Promise<Record<string, unknown>> {
  const [mine] = await db.select().from(studentSiteProfiles).where(and(eq(studentSiteProfiles.studentId, studentId), eq(studentSiteProfiles.siteId, siteId))).limit(1);
  if (mine) return mine.profile;
  const [any] = await db.select().from(studentSiteProfiles).where(eq(studentSiteProfiles.studentId, studentId)).limit(1);
  const profile = any?.profile ?? {};
  await db.insert(studentSiteProfiles).values({ studentId, siteId, profile }).onConflictDoNothing();
  return profile;
}

// ---- documents ----------------------------------------------------------------------------------------
async function liveDocs(applicationId: string) {
  return db.select().from(applicationDocuments)
    .where(and(eq(applicationDocuments.applicationId, applicationId), isNull(applicationDocuments.deletedAt)))
    .orderBy(desc(applicationDocuments.createdAt));
}
const docUrl = (d: { storageBucket: string; storageKey: string }) => `/api/files/${d.storageBucket}/${d.storageKey}`;

function docsView(rows: (typeof applicationDocuments.$inferSelect)[], docsOk: Record<string, boolean>): Record<string, PortalDoc> {
  const out: Record<string, PortalDoc> = {};
  for (const r of rows) {
    const key = DOC_KEY[r.type] ?? r.type;
    if (out[key]) continue; // newest first
    out[key] = { id: r.id, name: r.fileName ?? key, ok: !!docsOk[key], url: docUrl(r), mime: r.mimeType, size: r.sizeBytes, status: r.status, remarks: r.remarks };
  }
  return out;
}

// ---- views ----------------------------------------------------------------------------------------------
function paymentView(p: typeof payments.$inferSelect): PortalPayment {
  return {
    id: p.id, orderId: p.orderId, txnId: p.txnId, amountPaise: p.amountPaise, status: p.status, receiptNo: p.receiptNo, paidAt: iso(p.paidAt),
    gateway: p.gateway, purpose: p.purpose, failureReason: p.failureReason, createdAt: p.createdAt.toISOString(), invoiceNo: invoiceOf(p)?.no ?? null,
  };
}

export function applicationView(app: ApplicationRow, docRows: (typeof applicationDocuments.$inferSelect)[], pays: (typeof payments.$inferSelect)[]): Record<string, unknown> {
  const data = app.stepData as Record<string, unknown>;
  const flat: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) if (k !== "docsOk") flat[k] = v;
  const docsOk = (data.docsOk ?? {}) as Record<string, boolean>;
  const paid = pays.find((p) => p.status === "paid");
  const last = pays[0];
  const admitted = app.status === "admitted";
  return {
    ...flat,
    step: app.currentStep,
    confirmed: !!app.submittedAt,
    paid: !!paid,
    admitted,
    status: app.status,
    statusLabel: APPLICATION_STATUS_LABEL[app.status],
    remarks: app.remarks,
    verified: !!app.verifiedAt || app.status === "verified" || app.status === "admitted",
    // The number is reserved when the account is created but only shown to the candidate once the application is submitted.
    appNo: app.submittedAt ? app.applicationNo : "",
    txn: paid?.txnId ?? "",
    receiptNo: paid?.receiptNo ?? "",
    amountPaise: paid?.amountPaise ?? null,
    date: fmtDate(paid?.paidAt ?? app.submittedAt),
    submittedAt: iso(app.submittedAt),
    method: paid ? (paid.gateway === "razorpay" ? "Online (Razorpay)" : "Online (Test gateway)") : "",
    payInfo: paid ? `Order ${paid.orderId}` : "",
    lastPaymentStatus: paid ? "paid" : last?.status ?? null,
    lastPaymentFailure: !paid && last?.status === "failed" ? last.failureReason ?? "Payment was not completed" : null,
    enrol: typeof data.enrol === "string" && data.enrol ? data.enrol : admitted ? `ENR-${app.applicationNo}` : undefined,
    admitCard: typeof data.admitCardUrl === "string" && data.admitCardUrl ? data.admitCardUrl : null,
    result: typeof data.result === "string" && data.result ? data.result : null,
    docs: docsView(docRows, docsOk),
  };
}

/** Everything the portal needs for this student on this site (also creates the site profile + application on first use). */
export async function getPortalState(studentId: string, site: SiteRow): Promise<PortalState> {
  const [student] = await db.select().from(students).where(and(eq(students.id, studentId), isNull(students.deletedAt))).limit(1);
  if (!student) throw unauthorized();
  const profile = await ensureProfile(student.id, site.id);
  const { application } = await getOrCreateApplication(site.id, student.id);
  const [docRows, payRows, [settings], noticeRows] = await Promise.all([
    liveDocs(application.id),
    db.select().from(payments).where(and(eq(payments.applicationId, application.id))).orderBy(desc(payments.createdAt)),
    db.select({ fee: siteSettings.registrationFeePaise }).from(siteSettings).where(eq(siteSettings.siteId, site.id)).limit(1),
    db.select().from(notices)
      .where(and(or(eq(notices.siteId, site.id), isNull(notices.siteId)), eq(notices.status, "published"), isNull(notices.deletedAt)))
      .orderBy(desc(notices.pinned), desc(notices.publishedAt)).limit(15),
  ]);
  const p = (k: string) => (typeof profile[k] === "string" ? (profile[k] as string) : "");
  return {
    user: {
      name: student.name, father: p("father"), mother: p("mother"), dob: p("dob"), gender: p("gender"), mobile: student.mobile, email: student.email ?? "",
      mobileVerified: !!student.mobileVerifiedAt, emailVerified: !!student.emailVerifiedAt,
    },
    app: applicationView(application, docRows, payRows),
    fee: { paise: settings?.fee ?? null },
    payments: payRows.map(paymentView),
    notices: noticeRows.map((n) => ({ id: n.id, title: n.title, category: n.category, source: n.source, url: n.url, summary: n.summary, publishedAt: n.publishedAt.toISOString() })),
  };
}

// ---- application steps ------------------------------------------------------------------------------------
/** The chosen course must be offered on this site: in the site's scoped DB catalog (inst = department title) or in the static fallback list. */
async function assertCourseOffered(site: SiteRow, inst: string, course: string): Promise<void> {
  if (staticCourseOk(site.key as SiteKey, inst, course)) return;
  try {
    const dept = (await getDepartmentsScoped(site.key as SiteKey)).find((d) => d.title === inst || d.slug === inst);
    if (dept?.courses.some((c) => c.name === course || c.shortName === course)) return;
  } catch { /* catalog unavailable: only the static list applies */ }
  throw badRequest("Select a course offered on this site", [{ path: "course", message: "Select a course offered on this site" }]);
}

const STEP_LABEL: Record<number, string> = { 1: "address", 2: "academic", 3: "course", 4: "documents", 5: "personal" };

export async function saveStep(studentId: string, site: SiteRow, step: number, input: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { application } = await getOrCreateApplication(site.id, studentId);
  const parsed = stepSchema(step, site.key as SiteKey).parse(input);
  const patch: Parameters<typeof saveApplicationStep>[2] = { step: Math.max(application.currentStep, Math.min(step + 1, 5)), data: parsed };
  if (step === 3) {
    await assertCourseOffered(site, String(parsed.inst), String(parsed.course));
    patch.courseChoices = [String(parsed.course)]; patch.collegeChoices = [String(parsed.inst)];
  }
  if (step === 5) {
    // personal details live in the student's per-site profile, not in the application's step data
    const p = parsed as Record<string, string>;
    await ensureProfile(studentId, site.id);
    const [cur] = await db.select().from(studentSiteProfiles).where(and(eq(studentSiteProfiles.studentId, studentId), eq(studentSiteProfiles.siteId, site.id))).limit(1);
    await db.update(studentSiteProfiles).set({ profile: { ...(cur?.profile ?? {}), father: p.father, mother: p.mother, dob: p.dob, gender: p.gender } })
      .where(and(eq(studentSiteProfiles.studentId, studentId), eq(studentSiteProfiles.siteId, site.id)));
    patch.data = {};
  }
  if (step === 4) {
    const docRows = await liveDocs(application.id);
    const keys = Object.keys(docsView(docRows, {}));
    const ok = (parsed.docsOk ?? {}) as Record<string, boolean>;
    // only keep ticks for documents that actually exist
    patch.data = { docsOk: Object.fromEntries(keys.map((k) => [k, !!ok[k]])) };
    assertDocumentsComplete({ ...application.stepData, ...patch.data }, keys);
  }
  const row = await saveApplicationStep(application.id, studentId, patch);
  const [stu] = await db.select({ mobile: students.mobile }).from(students).where(eq(students.id, studentId)).limit(1);
  if (stu) void touchRegistrationDraft(site.id, stu.mobile, { step: STEP_LABEL[step] ?? `step ${step}`, fields: step === 3 ? { course: String(parsed.course), department: String(parsed.inst) } : step === 1 ? { state: String(parsed.state), city: String(parsed.city) } : {} });
  const [docRows, payRows] = await Promise.all([liveDocs(row.id), db.select().from(payments).where(eq(payments.applicationId, row.id)).orderBy(desc(payments.createdAt))]);
  return applicationView(row, docRows, payRows);
}

/** Throws 400 unless the stored application + documents are complete and valid (re-checked before taking payment). */
export async function assertApplicationReady(studentId: string, site: SiteRow): Promise<void> {
  const { application } = await getOrCreateApplication(site.id, studentId);
  if (!application.submittedAt) throw badRequest("Please complete and confirm your application before paying");
  validateWholeApplication(application.stepData, site.key as SiteKey, Object.keys(docsView(await liveDocs(application.id), {})));
}

/** Final validation of the whole form; marks it submitted (number becomes visible). Idempotent; still editable until payment. */
export async function submitApplication(studentId: string, site: SiteRow): Promise<Record<string, unknown>> {
  const { application } = await getOrCreateApplication(site.id, studentId);
  const docRows = await liveDocs(application.id);
  validateWholeApplication(application.stepData, site.key as SiteKey, Object.keys(docsView(docRows, {})));
  const profile = await ensureProfile(studentId, site.id);
  const personal = stepSchema(5, site.key as SiteKey).safeParse(profile);
  if (!personal.success) throw badRequest(`Personal details are incomplete: ${personal.error.issues[0]?.message ?? "invalid data"}`, personal.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  const row = await saveApplicationStep(application.id, studentId, { step: Math.max(application.currentStep, 5), submit: true });
  if (!application.submittedAt) {
    const [stu] = await db.select().from(students).where(eq(students.id, studentId)).limit(1);
    await emitEvent({ siteId: site.id, type: "registration_submitted", aggregateType: "application", aggregateId: row.id, idempotencyKey: `registration_submitted:${row.id}`,
      payload: { applicationNo: row.applicationNo, name: stu?.name, mobile: stu?.mobile, email: stu?.email, course: (row.courseChoices ?? [])[0] ?? null } });
    if (stu) void touchRegistrationDraft(site.id, stu.mobile, { step: "submitted" });
  }
  const payRows = await db.select().from(payments).where(eq(payments.applicationId, row.id)).orderBy(desc(payments.createdAt));
  return applicationView(row, docRows, payRows);
}

// ---- documents ------------------------------------------------------------------------------------------------
function imageSize(buf: Buffer): { w: number; h: number } | null {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m === 0xff) { i++; continue; }
      if ((m >= 0xc0 && m <= 0xcf) && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** Photograph / signature specs: image only (JPG/PNG), sensible pixel dimensions. */
function assertImageSpec(type: string, mime: string, body: Buffer): void {
  if (type !== "photo" && type !== "signature") return;
  const label = type === "photo" ? "Photograph" : "Signature";
  if (mime === "application/pdf") throw badRequest(`${label} must be a JPG or PNG image`);
  const s = imageSize(body);
  if (!s) throw badRequest(`${label} image could not be read. Please upload a valid JPG or PNG`);
  if (type === "photo") {
    if (s.w < 100 || s.h < 100) throw badRequest("Photograph is too small (minimum 100 x 100 pixels)");
    if (s.w > 6000 || s.h > 6000) throw badRequest("Photograph is too large (maximum 6000 x 6000 pixels)");
    const ratio = s.w / s.h;
    if (ratio < 0.5 || ratio > 1.3) throw badRequest("Photograph must be a portrait or square passport-size image");
  } else {
    if (s.w < 100 || s.h < 30) throw badRequest("Signature image is too small (minimum 100 x 30 pixels)");
    if (s.w > 6000 || s.h > 6000) throw badRequest("Signature image is too large");
  }
}

export async function uploadDocument(studentId: string, site: SiteRow, type: string, file: { name: string; mime: string; body: Buffer }): Promise<PortalDoc> {
  if (!DOC_TYPES.includes(type)) throw badRequest("Unknown document type");
  if (file.body.length > MAX_DOC_BYTES) throw badRequest("File must be 2 MB or smaller");
  const { application } = await getOrCreateApplication(site.id, studentId);
  if (application.status !== "new" && application.status !== "docs_pending") throw conflict("Application is locked and documents can no longer be changed");
  const { mime } = validateDocument(file);
  assertImageSpec(type, mime, file.body);
  const stored = await storeApplicationDocument(application.id, type, file);
  const olds = await db.select().from(applicationDocuments).where(and(eq(applicationDocuments.applicationId, application.id), eq(applicationDocuments.type, type), isNull(applicationDocuments.deletedAt)));
  const [row] = await db.insert(applicationDocuments).values({ applicationId: application.id, type, ...stored }).returning();
  const now = new Date();
  for (const o of olds) {
    await db.update(applicationDocuments).set({ deletedAt: now }).where(eq(applicationDocuments.id, o.id));
    await getStorageProvider().remove("documents", o.storageKey).catch((e) => console.error("[docs] could not remove old file", e instanceof Error ? e.message : e));
  }
  // a replaced file must be re-checked by the candidate
  const ok = { ...((application.stepData.docsOk ?? {}) as Record<string, boolean>) };
  delete ok[DOC_KEY[type] ?? type];
  await saveApplicationStep(application.id, studentId, { data: { docsOk: ok } });
  return { id: row.id, name: row.fileName ?? type, ok: false, url: docUrl(row), mime: row.mimeType, size: row.sizeBytes, status: row.status, remarks: row.remarks };
}

export async function removeDocument(studentId: string, site: SiteRow, type: string): Promise<void> {
  if (!DOC_TYPES.includes(type)) throw badRequest("Unknown document type");
  const { application } = await getOrCreateApplication(site.id, studentId);
  if (application.status !== "new" && application.status !== "docs_pending") throw conflict("Application is locked and documents can no longer be changed");
  const rows = await db.select().from(applicationDocuments).where(and(eq(applicationDocuments.applicationId, application.id), eq(applicationDocuments.type, type), isNull(applicationDocuments.deletedAt)));
  if (!rows.length) throw notFound("Document not found");
  if (rows.some((r) => r.status === "verified" && application.status !== "docs_pending")) throw conflict("A verified document cannot be removed");
  const now = new Date();
  for (const r of rows) {
    await db.update(applicationDocuments).set({ deletedAt: now }).where(eq(applicationDocuments.id, r.id));
    await getStorageProvider().remove("documents", r.storageKey).catch(() => undefined);
  }
  const ok = { ...((application.stepData.docsOk ?? {}) as Record<string, boolean>) };
  delete ok[DOC_KEY[type] ?? type];
  await saveApplicationStep(application.id, studentId, { data: { docsOk: ok } });
}

export async function listDocuments(studentId: string, site: SiteRow): Promise<Record<string, PortalDoc>> {
  const { application } = await getOrCreateApplication(site.id, studentId);
  return docsView(await liveDocs(application.id), (application.stepData.docsOk ?? {}) as Record<string, boolean>);
}

/** Does this storage key belong to a document of this student? (used by the file download route) */
export async function documentOwnerSite(key: string): Promise<{ studentId: string; siteId: string; mime: string | null } | null> {
  const [row] = await db.select({ studentId: applications.studentId, siteId: applications.siteId, mime: applicationDocuments.mimeType })
    .from(applicationDocuments)
    .innerJoin(applications, eq(applications.id, applicationDocuments.applicationId))
    .where(and(eq(applicationDocuments.storageKey, key), isNull(applicationDocuments.deletedAt))).limit(1);
  return row ?? null;
}

// ---- password -----------------------------------------------------------------------------------------------------
/** Change password after verifying the current one. Revokes other sessions; returns a fresh cookie header for this one. */
export async function changeStudentPassword(studentId: string, current: string, next: string): Promise<string> {
  const problem = passwordProblem(next);
  if (problem) throw badRequest(problem);
  const [s] = await db.select().from(students).where(eq(students.id, studentId)).limit(1);
  if (!s) throw unauthorized();
  if (!(await verifyPassword(current, s.passwordHash))) throw badRequest("Current password is incorrect.");
  const [row] = await db.update(students).set({ passwordHash: await hashPassword(next), tokenVersion: s.tokenVersion + 1 }).where(eq(students.id, studentId)).returning();
  return studentCookieHeader(row);
}
