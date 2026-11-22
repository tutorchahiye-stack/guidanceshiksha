import { and, desc, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { db, type DbOrTx } from "../db/client";
import { leadDrafts, leadNotes, leads } from "../db/schema";
import { emitEvent } from "./outbox";
import type { LeadStatus } from "../db/enums";
import { normalizeMobile } from "../auth/student";
import { badRequest } from "../api/errors";

export type LeadRow = typeof leads.$inferSelect;
export type CreateLeadInput = {
  siteId: string;
  source?: string;
  name: string;
  mobile: string;
  email?: string | null;
  city?: string | null;
  course?: string | null;
  message?: string | null;
  utm?: Record<string, string>;
  pageUrl?: string | null;
  consent?: boolean;
  ip?: string | null;
  /** Browser session id + form key of the submitting form: matching open drafts are marked converted. */
  sessionId?: string | null;
  formKey?: string | null;
  status?: LeadStatus;
};

const DUP_WINDOW_DAYS = 30;

/**
 * Create a lead from any public form. Mobile is normalised (400 if invalid). A second lead from the same mobile
 * on the same site within 30 days is stored with status "duplicate" and `duplicate_of` pointing at the first, so
 * nothing is lost but counsellors only work the original.
 */
export async function createLead(input: CreateLeadInput, d: DbOrTx = db): Promise<LeadRow> {
  const mobile = normalizeMobile(input.mobile);
  if (!mobile) throw badRequest("Enter a valid 10-digit mobile number");
  const since = new Date(Date.now() - DUP_WINDOW_DAYS * 86400_000);
  const [orig] = await d.select().from(leads)
    .where(and(eq(leads.siteId, input.siteId), eq(leads.mobile, mobile), isNull(leads.deletedAt), isNull(leads.duplicateOf), gt(leads.createdAt, since)))
    .orderBy(desc(leads.createdAt)).limit(1);
  const [row] = await d.insert(leads).values({
    siteId: input.siteId,
    source: input.source ?? "website",
    name: input.name.trim(),
    mobile,
    email: input.email?.trim().toLowerCase() || null,
    city: input.city?.trim() || null,
    course: input.course?.trim() || null,
    message: input.message?.trim() || null,
    utm: input.utm ?? {},
    ...utmColumns(input.utm),
    pageUrl: input.pageUrl ?? null,
    consent: input.consent ?? false,
    ip: input.ip ?? null,
    status: orig ? "duplicate" : (input.status ?? "new"),
    duplicateOf: orig?.id ?? null,
  }).returning();
  await convertDrafts(row, input.sessionId ?? null, d);
  await emitEvent({ siteId: row.siteId, type: "lead_created", aggregateType: "lead", aggregateId: row.id, idempotencyKey: `lead_created:${row.id}`,
    payload: { source: row.source, status: row.status, course: row.course, utmSource: row.utmSource, utmCampaign: row.utmCampaign } }, d);
  return row;
}

const cap = (v: unknown, n: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);
/** utm_* / referrer mirrored from the jsonb capture into the indexed columns. */
export function utmColumns(utm: Record<string, string> | undefined): Partial<typeof leads.$inferInsert> {
  const u = utm ?? {};
  return { utmSource: cap(u.utm_source, 120), utmMedium: cap(u.utm_medium, 120), utmCampaign: cap(u.utm_campaign, 200), utmTerm: cap(u.utm_term, 200), utmContent: cap(u.utm_content, 200), referrer: cap(u.referrer, 300) };
}

/** After a real submission: every open draft of this browser session (and of the same mobile) on the site points at the lead. */
async function convertDrafts(lead: LeadRow, sessionId: string | null, d: DbOrTx): Promise<void> {
  try {
    const match = [eq(leadDrafts.mobile, lead.mobile)];
    if (sessionId) match.push(eq(leadDrafts.sessionId, sessionId));
    await d.update(leadDrafts).set({ convertedLeadId: lead.id })
      .where(and(eq(leadDrafts.siteId, lead.siteId), isNull(leadDrafts.convertedLeadId), or(...match)));
  } catch (e) { if (d === db) console.error("[leads] draft conversion failed:", e instanceof Error ? e.message : e); else throw e; }
}

export async function addLeadNote(leadId: string, authorId: string | null, body: string, kind: "note" | "call" | "status" | "assign" | "system" = "note", meta: Record<string, unknown> = {}, d: DbOrTx = db) {
  const [n] = await d.insert(leadNotes).values({ leadId, authorId, body, kind, meta }).returning();
  return n;
}

/** Change status + log an activity entry in one transaction. */
export async function setLeadStatus(leadId: string, status: LeadStatus, authorId: string | null): Promise<LeadRow | null> {
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(leads).where(eq(leads.id, leadId)).limit(1);
    if (!before) return null;
    const [row] = await tx.update(leads).set({ status }).where(eq(leads.id, leadId)).returning();
    await addLeadNote(leadId, authorId, `Status: ${before.status} -> ${status}`, "status", { from: before.status, to: status }, tx);
    return row;
  });
}

// ---------------------------------------------------------------------------------------------------- partial forms (lead drafts)
export type DraftRow = typeof leadDrafts.$inferSelect;
/** Field names that must never be stored (credentials, OTPs, card / Aadhaar-like numbers). */
export const SENSITIVE_FIELD = /pass|otp|aadhaar|aadhar|card|cvv|cvc|pin\b|ssn|secret|token/i;
const NAME_KEYS = ["name", "fullname", "full_name", "candidatename", "studentname", "yourname"];
const MOBILE_KEYS = ["mobile", "phone", "phonenumber", "mobilenumber", "contact", "whatsapp", "tel"];
const EMAIL_KEYS = ["email", "emailid", "mail"];
const MAX_FIELDS = 40;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Clean the raw field map: strings only, trimmed + capped, sensitive names dropped, at most 40 keys. */
export function cleanDraftFields(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (Object.keys(out).length >= MAX_FIELDS) break;
    const key = k.trim().slice(0, 60);
    if (!key || key.startsWith("_") || SENSITIVE_FIELD.test(key)) continue;
    const val = typeof v === "number" || typeof v === "boolean" ? String(v) : typeof v === "string" ? v : null;
    if (val === null) continue;
    out[key] = val.trim().slice(0, 500);
  }
  return out;
}
const pick = (f: Record<string, string>, keys: string[]): string | null => {
  for (const [k, v] of Object.entries(f)) if (v && keys.includes(k.toLowerCase().replace(/[\s-]/g, ""))) return v;
  return null;
};

export type SaveDraftInput = {
  siteId: string; sessionId: string; formKey: string; fields: Record<string, unknown>; step?: string | null;
  utm?: Record<string, string>; pageUrl?: string | null; referrer?: string | null; ip?: string | null; userAgent?: string | null;
};

/**
 * Upsert one partial form (merged per site + session + form). Stored only once the visitor typed something identifiable:
 * a valid-looking mobile, an e-mail, or a name of 2+ characters. Returns null when nothing is stored yet.
 */
export async function saveLeadDraft(input: SaveDraftInput): Promise<{ id: string; converted: boolean } | null> {
  const clean = cleanDraftFields(input.fields);
  const name = pick(clean, NAME_KEYS);
  const mobileRaw = pick(clean, MOBILE_KEYS);
  const mobile = mobileRaw ? normalizeMobile(mobileRaw) : null;
  const emailRaw = pick(clean, EMAIL_KEYS);
  const email = emailRaw && EMAIL_RE.test(emailRaw) ? emailRaw.toLowerCase() : null;
  const [existing] = await db.select().from(leadDrafts)
    .where(and(eq(leadDrafts.siteId, input.siteId), eq(leadDrafts.sessionId, input.sessionId), eq(leadDrafts.formKey, input.formKey))).limit(1);
  const identifiable = (name && name.length >= 2) || mobile || email;
  if (!existing && !identifiable) return null;
  if (existing?.convertedLeadId) return { id: existing.id, converted: true };

  const fields = { ...(existing?.fields ?? {}), ...clean };
  for (const [k, v] of Object.entries(clean)) if (v === "") delete fields[k]; // a cleared field disappears
  const lastField = Object.keys(clean).pop();
  const patch = {
    fields,
    lastStep: (input.step || lastField || existing?.lastStep || null)?.toString().slice(0, 80) ?? null,
    name: name ?? existing?.name ?? null,
    mobile: mobile ?? existing?.mobile ?? null,
    email: email ?? existing?.email ?? null,
    utm: Object.keys(input.utm ?? {}).length ? input.utm! : existing?.utm ?? {},
    pageUrl: input.pageUrl ?? existing?.pageUrl ?? null,
    referrer: input.referrer ?? existing?.referrer ?? null,
    ip: input.ip ?? existing?.ip ?? null,
    userAgent: input.userAgent?.slice(0, 300) ?? existing?.userAgent ?? null,
    updatedAt: new Date(),
  };
  if (existing) {
    await db.update(leadDrafts).set(patch).where(eq(leadDrafts.id, existing.id));
    return { id: existing.id, converted: false };
  }
  const [row] = await db.insert(leadDrafts).values({ siteId: input.siteId, sessionId: input.sessionId, formKey: input.formKey, ...patch })
    .onConflictDoNothing().returning({ id: leadDrafts.id });
  return row ? { id: row.id, converted: false } : null;
}

/** Registration progress: keeps the candidate's draft (found by mobile) in step with the application so abandoned registrations show up in admin. */
export async function touchRegistrationDraft(siteId: string, mobile: string, patch: { step?: string; fields?: Record<string, unknown>; leadId?: string }): Promise<void> {
  try {
    const [d] = await db.select().from(leadDrafts).where(and(eq(leadDrafts.siteId, siteId), eq(leadDrafts.formKey, "registration"), eq(leadDrafts.mobile, mobile))).orderBy(desc(leadDrafts.updatedAt)).limit(1);
    if (!d) return;
    await db.update(leadDrafts).set({
      lastStep: patch.step ?? d.lastStep, fields: { ...d.fields, ...cleanDraftFields(patch.fields ?? {}) },
      convertedLeadId: patch.leadId ?? d.convertedLeadId, updatedAt: new Date(),
    }).where(eq(leadDrafts.id, d.id));
  } catch (e) { console.error("[leads] registration draft update failed:", e instanceof Error ? e.message : e); }
}

/** Admin: turn an incomplete draft into a lead with status "incomplete" (needs a valid mobile because leads.mobile is mandatory). */
export async function promoteDraft(draftId: string, adminId: string | null): Promise<LeadRow> {
  const [d] = await db.select().from(leadDrafts).where(eq(leadDrafts.id, draftId)).limit(1);
  if (!d) throw badRequest("Draft not found");
  if (d.convertedLeadId) throw badRequest("This draft is already a lead");
  if (!d.mobile) throw badRequest("This visitor never entered a valid mobile number, so it cannot become a lead yet");
  const f = d.fields as Record<string, string>;
  const lead = await createLead({
    siteId: d.siteId, source: `draft:${d.formKey}`.slice(0, 80), name: d.name || "(name not given)", mobile: d.mobile, email: d.email,
    city: pick(f, ["city", "location"]), course: pick(f, ["course", "interest", "programme", "program"]), message: pick(f, ["message", "query", "comments"]),
    utm: d.utm, pageUrl: d.pageUrl, status: "incomplete", sessionId: d.sessionId, ip: d.ip,
  });
  await db.update(leadDrafts).set({ convertedLeadId: lead.id }).where(eq(leadDrafts.id, d.id));
  await addLeadNote(lead.id, adminId, `Promoted from an incomplete ${d.formKey} form (last step: ${d.lastStep ?? "-"})`, "system", { draftId: d.id });
  return lead;
}

const ABANDON_AFTER_MIN = 30;
/** Emit `draft_abandoned` once for every open draft that has a mobile or e-mail and was idle for 30+ minutes. Cheap; called from the admin list. */
export async function sweepAbandonedDrafts(): Promise<number> {
  const cutoff = new Date(Date.now() - ABANDON_AFTER_MIN * 60_000);
  const rows = await db.select().from(leadDrafts)
    .where(and(isNull(leadDrafts.convertedLeadId), lt(leadDrafts.updatedAt, cutoff), or(sql`${leadDrafts.mobile} is not null`, sql`${leadDrafts.email} is not null`)))
    .orderBy(desc(leadDrafts.updatedAt)).limit(200);
  for (const d of rows) {
    await emitEvent({ siteId: d.siteId, type: "draft_abandoned", aggregateType: "lead_draft", aggregateId: d.id, idempotencyKey: `draft_abandoned:${d.id}`,
      payload: { formKey: d.formKey, name: d.name, mobile: d.mobile, email: d.email, lastStep: d.lastStep, filled: Object.keys(d.fields).length } });
  }
  return rows.length;
}


/**
 * A verified registration is a real lead. Re-uses the existing lead of the same mobile (adds a note + fills a missing e-mail),
 * otherwise creates one with source "registration"; the registration draft is linked to it. Never throws.
 */
export async function ensureRegistrationLead(siteId: string, s: { name: string; mobile: string; email: string | null }): Promise<void> {
  try {
    const [d] = await db.select().from(leadDrafts).where(and(eq(leadDrafts.siteId, siteId), eq(leadDrafts.formKey, "registration"), eq(leadDrafts.mobile, s.mobile))).orderBy(desc(leadDrafts.updatedAt)).limit(1);
    const [existing] = await db.select().from(leads).where(and(eq(leads.siteId, siteId), eq(leads.mobile, s.mobile), isNull(leads.deletedAt), isNull(leads.duplicateOf))).orderBy(desc(leads.createdAt)).limit(1);
    let lead = existing;
    if (lead) {
      if (!lead.email && s.email) await db.update(leads).set({ email: s.email }).where(eq(leads.id, lead.id));
      await addLeadNote(lead.id, null, "Verified mobile and registered on the candidate portal", "system", { event: "registered" });
    } else {
      lead = await createLead({ siteId, source: "registration", name: s.name, mobile: s.mobile, email: s.email, utm: d?.utm, pageUrl: d?.pageUrl, sessionId: d?.sessionId, consent: true, ip: d?.ip });
    }
    await touchRegistrationDraft(siteId, s.mobile, { step: "account verified", leadId: lead.id });
  } catch (e) { console.error("[leads] registration lead failed:", e instanceof Error ? e.message : e); }
}
