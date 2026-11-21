import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db, type DbOrTx } from "../db/client";
import { leadNotes, leads } from "../db/schema";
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
    pageUrl: input.pageUrl ?? null,
    consent: input.consent ?? false,
    ip: input.ip ?? null,
    status: orig ? "duplicate" : "new",
    duplicateOf: orig?.id ?? null,
  }).returning();
  return row;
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
