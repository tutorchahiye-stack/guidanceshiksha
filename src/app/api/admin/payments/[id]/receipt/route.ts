import { and, eq, inArray } from "drizzle-orm";
import { audit, conflict, notFound, route } from "../../../_lib/deps";
import { idParams } from "../../../_lib/util";
import { applications, payments, siteSettings, sites as sitesT, students } from "@/server/db/schema";
import { db } from "@/server/db";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Printable receipt (HTML; use the browser's Save as PDF). Only for paid / refunded payments. */
export const GET = route({ auth: "admin", permission: { feature: "payments", action: "view" }, params: idParams }, async ({ params, sites, admin, ip, requestId }) => {
  const [p] = await db.select().from(payments).where(and(eq(payments.id, params.id), inArray(payments.siteId, sites))).limit(1);
  if (!p) throw notFound("Payment not found");
  if (!p.receiptNo) throw conflict("No receipt: this payment was not completed");
  const [site] = await db.select().from(sitesT).where(eq(sitesT.id, p.siteId)).limit(1);
  const [st] = p.studentId ? await db.select().from(students).where(eq(students.id, p.studentId)).limit(1) : [];
  const [app] = p.applicationId ? await db.select().from(applications).where(eq(applications.id, p.applicationId)).limit(1) : [];
  const [cfg] = await db.select({ contact: siteSettings.contact }).from(siteSettings).where(eq(siteSettings.siteId, p.siteId)).limit(1);
  await audit({ admin, ip, requestId }, { action: "payment.receipt_view", entity: "payment", entityId: p.id, siteId: p.siteId });
  const amount = (p.amountPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 });
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Receipt ${esc(p.receiptNo)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;max-width:640px;margin:32px auto;padding:0 16px;color:#111}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px 0;border-bottom:1px solid #ddd}td:first-child{color:#555;width:38%}.tot{font-size:22px;font-weight:700}@media print{button{display:none}}</style></head><body>
<h1>${esc(site?.name ?? "Receipt")}</h1><p style="color:#555;margin:2px 0 0">${esc(site?.legalEntity ?? "")} ${esc(site?.domain ?? "")}${cfg?.contact?.phones?.[0] ? " | " + esc(cfg.contact.phones[0]) : ""}</p>
<h2 style="margin:20px 0 0">Payment receipt${p.status === "refunded" ? " (REFUNDED)" : ""}</h2>
<table><tr><td>Receipt no.</td><td>${esc(p.receiptNo)}</td></tr><tr><td>Date</td><td>${esc((p.paidAt ?? p.createdAt).toISOString().slice(0, 10))}</td></tr>
<tr><td>Received from</td><td>${esc(st?.name)} (${esc(st?.mobile)})</td></tr><tr><td>Application no.</td><td>${esc(app?.applicationNo ?? "-")}</td></tr>
<tr><td>For</td><td>${esc(p.purpose.replace(/_/g, " "))}</td></tr><tr><td>Transaction</td><td>${esc(p.txnId ?? p.orderId)} (${esc(p.gateway)})</td></tr>
<tr><td>Amount</td><td class="tot">&#8377; ${amount}</td></tr></table>
<p style="color:#555;margin-top:24px">This is a computer generated receipt.</p><button onclick="print()">Print / Save as PDF</button></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'" } });
});
