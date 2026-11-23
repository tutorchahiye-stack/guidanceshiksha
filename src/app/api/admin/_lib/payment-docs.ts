/* eslint-disable @typescript-eslint/no-explicit-any */
/** Printable invoice / receipt for a payment (admin). HTML with a print button: "Print / Save as PDF" gives the PDF. */
import { and, eq, inArray } from "drizzle-orm";
import { conflict, notFound } from "./deps";
import { applications, payments, siteSettings, sites as sitesT, students } from "@/server/db/schema";
import { db } from "@/server/db";
import { ensureDocumentNumbers, invoiceOf } from "@/server/services/invoices";

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const inr = (paise: number) => (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export const DOC_HEADERS = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'" };

export async function renderPaymentDoc(id: string, sites: string[], kind: "invoice" | "receipt", autoPrint: boolean): Promise<{ html: string; siteId: string; paymentId: string }> {
  const [found] = await db.select({ id: payments.id }).from(payments).where(and(eq(payments.id, id), inArray(payments.siteId, sites))).limit(1);
  if (!found) throw notFound("Payment not found");
  const p = await ensureDocumentNumbers(found.id);
  if (!p) throw notFound("Payment not found");
  if (p.status !== "paid" && p.status !== "refunded") throw conflict("No invoice or receipt: this payment was not completed");
  const inv = invoiceOf(p);
  const [site] = await db.select().from(sitesT).where(eq(sitesT.id, p.siteId)).limit(1);
  const [st] = p.studentId ? await db.select().from(students).where(eq(students.id, p.studentId)).limit(1) : [];
  const [app] = p.applicationId ? await db.select().from(applications).where(eq(applications.id, p.applicationId)).limit(1) : [];
  const [cfg] = await db.select({ contact: siteSettings.contact }).from(siteSettings).where(eq(siteSettings.siteId, p.siteId)).limit(1);
  const number = kind === "invoice" ? inv?.no : p.receiptNo;
  const title = kind === "invoice" ? "Invoice" : "Payment receipt";
  const course = ((app?.courseChoices ?? [])[0] as string | undefined) ?? "";
  const refunded = p.status === "refunded";
  const refund = (p.raw as Record<string, any>).refund as { at?: string; reason?: string; reference?: string } | undefined;
  const row = (k: string, v: unknown) => `<tr><td>${esc(k)}</td><td>${v === undefined || v === null || v === "" ? "-" : esc(v)}</td></tr>`;
  const colour = refunded ? "#b42318" : "#1c8a3c";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)} ${esc(number)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;max-width:680px;margin:32px auto;padding:0 16px;color:#111}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px 0;border-bottom:1px solid #ddd;vertical-align:top}td:first-child{color:#555;width:38%}.tot{font-size:22px;font-weight:700}.tag{display:inline-block;border:2px solid ${colour};color:${colour};font-weight:700;font-size:14px;padding:2px 12px;letter-spacing:.08em}@media print{button{display:none}}</style></head><body>
<h1>${esc(site?.name ?? title)}</h1><p style="color:#555;margin:2px 0 0">${esc(site?.legalEntity ?? "")} ${esc(site?.domain ?? "")}${cfg?.contact?.phones?.[0] ? " | " + esc(cfg.contact.phones[0]) : ""}${cfg?.contact?.emails?.[0] ? " | " + esc(cfg.contact.emails[0]) : ""}</p>
<h2 style="margin:20px 0 6px">${esc(title)} <span class="tag">${refunded ? "REFUNDED" : "PAID"}</span></h2>
<table>${kind === "invoice" ? row("Invoice no.", inv?.no) + row("Financial year", inv?.fy) : ""}${row("Receipt no.", p.receiptNo)}${kind === "receipt" ? row("Invoice no.", inv?.no) : ""}
${row("Date", day(p.paidAt ?? p.createdAt))}${row("Billed to", st ? `${st.name} (${st.mobile})` : "")}${row("Email", st?.email)}${row("Application no.", app?.applicationNo)}${row("Course", course)}
${row("For", p.purpose.replace(/_/g, " "))}${row("Payment gateway", p.gateway === "razorpay" ? "Razorpay" : "Test gateway (mock)")}${row("Order id", p.orderId)}${row("Gateway payment / txn id", p.txnId)}
<tr><td>Amount</td><td class="tot">&#8377; ${inr(p.amountPaise)}</td></tr>
${refunded ? row("Refund", `${refund?.reason ?? ""}${refund?.reference ? ` (ref ${refund.reference})` : ""}`) : ""}</table>
<p style="color:#555;margin-top:18px;font-size:12px">GST: no tax breakup is configured for this site, so the amount shown is the total charged. This is a computer generated document and needs no signature.</p>
<button onclick="print()">Print / Save as PDF</button>${autoPrint ? `<script>addEventListener("load",function(){setTimeout(print,300)})</script>` : ""}</body></html>`;
  return { html, siteId: p.siteId, paymentId: p.id };
}
