/**
 * Invoice / receipt numbering. Numbers come from the `counters` table (atomic INSERT .. ON CONFLICT upsert), so
 * they are unique and gap-tolerant under concurrency. Invoice no: <SITE>-INV-<FY>-<6 digits>, FY = Indian financial
 * year (Apr-Mar), e.g. GS-INV-2026-27-000123 / JEE-INV-... / CUET-INV-... . Stored in payments.raw.invoice (no schema change).
 */
import { and, eq } from "drizzle-orm";
import { db, type DbOrTx } from "../db/client";
import { payments, sites } from "../db/schema";
import { nextReceiptNo, nextSeq } from "../db/helpers";

export type InvoiceInfo = { no: string; fy: string; issuedAt: string };
export type PaymentRow = typeof payments.$inferSelect;

const SITE_DOC_PREFIX: Record<string, string> = { guidance: "GS", jee: "JEE", cuet: "CUET" };
export const siteDocPrefix = (siteKey: string): string => SITE_DOC_PREFIX[siteKey] ?? siteKey.toUpperCase().slice(0, 4);

/** Indian financial year label for a date (IST): Apr 2026 - Mar 2027 -> "2026-27". */
export function financialYear(d: Date): string {
  const ist = new Date(d.getTime() + 5.5 * 3600_000);
  const y = ist.getUTCFullYear(), m = ist.getUTCMonth(); // 0 = Jan
  const start = m >= 3 ? y : y - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}

export const invoiceOf = (p: Pick<PaymentRow, "raw">): InvoiceInfo | null => {
  const i = (p.raw as Record<string, unknown>)?.invoice as InvoiceInfo | undefined;
  return i?.no ? i : null;
};

export async function nextInvoiceNo(d: DbOrTx, siteId: string, siteKey: string, when: Date): Promise<InvoiceInfo> {
  const fy = financialYear(when);
  const n = await nextSeq(d, siteId, `invoice_${fy}`);
  return { no: `${siteDocPrefix(siteKey)}-INV-${fy}-${String(n).padStart(6, "0")}`, fy, issuedAt: new Date().toISOString() };
}

/**
 * Lazy backfill: guarantees a paid/refunded payment has a receipt number and an invoice number. Row-locked, so concurrent
 * callers (admin opening the same payment twice, webhook + callback) get the same numbers. Returns the fresh row.
 */
export async function ensureDocumentNumbers(paymentId: string): Promise<PaymentRow | null> {
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(payments).where(eq(payments.id, paymentId)).for("update").limit(1);
    if (!p) return null;
    if (p.status !== "paid" && p.status !== "refunded") return p;
    if (invoiceOf(p) && p.receiptNo) return p;
    const [site] = await tx.select().from(sites).where(and(eq(sites.id, p.siteId))).limit(1);
    const when = p.paidAt ?? p.createdAt;
    const receiptNo = p.receiptNo ?? (await nextReceiptNo(tx, p.siteId, site?.appNoPrefix ?? "RC", when));
    const invoice = invoiceOf(p) ?? (await nextInvoiceNo(tx, p.siteId, site?.key ?? "guidance", when));
    const [row] = await tx.update(payments).set({ receiptNo, raw: { ...p.raw, invoice } }).where(eq(payments.id, p.id)).returning();
    return row;
  });
}
