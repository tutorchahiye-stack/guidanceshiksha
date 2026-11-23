/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import { audit, csvResponse, orderBy, route, toCsv } from "../../_lib/deps";
import { INVOICE_NO, PAY_SORTS, payListQuery, payWhere } from "../../_lib/payments";
import { DOC_HEADERS, esc, inr } from "../../_lib/payment-docs";
import { siteKeyMap } from "../../_lib/util";
import { applications, payments, students } from "@/server/db/schema";
import { db } from "@/server/db";
import { ensureDocumentNumbers } from "@/server/services/invoices";

const ist = (d: Date | null) => (d ? d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "");
const HEAD = ["Invoice no", "Receipt no", "Site", "Student", "Mobile", "Application", "Purpose", "Amount (INR)", "Status", "Gateway", "Order", "Txn", "Paid at", "Created", "Payment ID"];

/**
 * Payments export for the current filters (status, purpose, created date range, search, site scope).
 * ?format=csv (default) | xls (Excel XML, opens in Excel/LibreOffice) | print (printable A4 report: Print / Save as PDF).
 * Every format ends with a totals row (paid total + counts per status).
 */
export const GET = route({ auth: "admin", permission: { feature: "payments", action: "export" }, query: payListQuery, rateLimit: { key: "admin-export", limit: 30, windowSec: 600 } }, async ({ query, sites, admin, ip, requestId }) => {
  const k = query as any;
  const w = payWhere(k, sites);
  const load = () => db.select({ p: payments, invoiceNo: INVOICE_NO, name: students.name, mobile: students.mobile, appNo: applications.applicationNo }).from(payments)
    .leftJoin(students, eq(students.id, payments.studentId)).leftJoin(applications, eq(applications.id, payments.applicationId))
    .where(w).orderBy(orderBy(PAY_SORTS, k.sort, k.order, payments.createdAt)).limit(20000);
  let rows = await load();
  // lazy backfill: paid rows created before numbering existed get their receipt / invoice number now (bounded per export)
  const missing = rows.filter((r) => (r.p.status === "paid" || r.p.status === "refunded") && (!r.invoiceNo || !r.p.receiptNo)).slice(0, 300);
  if (missing.length) { for (const m of missing) await ensureDocumentNumbers(m.p.id); rows = await load(); }
  const keys = await siteKeyMap();
  const totals = { paid: 0, refunded: 0, pending: 0, failed: 0 };
  const counts: Record<string, number> = {};
  for (const r of rows) {
    counts[r.p.status] = (counts[r.p.status] ?? 0) + 1;
    if (r.p.status === "paid") totals.paid += r.p.amountPaise;
    else if (r.p.status === "refunded") totals.refunded += r.p.amountPaise;
    else if (r.p.status === "failed") totals.failed += r.p.amountPaise;
    else totals.pending += r.p.amountPaise;
  }
  const line = (r: (typeof rows)[number]): string[] => [r.invoiceNo ?? "", r.p.receiptNo ?? "", keys.get(r.p.siteId) ?? "", r.name ?? "", r.mobile ?? "", r.appNo ?? "", r.p.purpose,
    (r.p.amountPaise / 100).toFixed(2), r.p.status, r.p.gateway, r.p.orderId, r.p.txnId ?? "", ist(r.p.paidAt), ist(r.p.createdAt), r.p.id];
  const totalLine = ["TOTAL", "", "", `${rows.length} payments`, "", "", "Collected (paid)", (totals.paid / 100).toFixed(2), `paid ${counts.paid ?? 0}`, "", "", "", "", "", ""];
  const refundLine = ["", "", "", "", "", "", "Refunded", (totals.refunded / 100).toFixed(2), `refunded ${counts.refunded ?? 0}`, "", "", "", "", "", ""];
  const fmt = String(k.format ?? "csv");
  const stamp = new Date().toISOString().slice(0, 10);
  await audit({ admin, ip, requestId }, { action: "payment.export", entity: "payment", after: { rows: rows.length, format: fmt, status: k.status, from: k.from, to: k.to } });

  if (fmt === "xls") {
    const cell = (v: string, num = false) => `<Cell><Data ss:Type="${num ? "Number" : "String"}">${esc(v)}</Data></Cell>`;
    const tr = (cells: string[]) => `<Row>${cells.map((c, i) => cell(c, i === 7 && c !== "" && !isNaN(Number(c)))).join("")}</Row>`;
    const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Payments"><Table>${tr(HEAD)}${rows.map((r) => tr(line(r))).join("")}${tr(totalLine)}${tr(refundLine)}</Table></Worksheet></Workbook>`;
    return new Response(xml, { headers: { "Content-Type": "application/vnd.ms-excel; charset=utf-8", "Content-Disposition": `attachment; filename="payments-${stamp}.xls"`, "Cache-Control": "no-store" } });
  }
  if (fmt === "print") {
    const range = `${k.from ? esc(k.from) : "start"} to ${k.to ? esc(k.to) : "today"}`;
    const body = rows.slice(0, 2000).map((r) => `<tr><td>${esc(r.invoiceNo ?? "")}</td><td>${esc(r.p.receiptNo ?? "")}</td><td>${esc(keys.get(r.p.siteId) ?? "")}</td><td>${esc(r.name ?? "")}<br><small>${esc(r.mobile ?? "")} ${esc(r.appNo ?? "")}</small></td><td class="n">${inr(r.p.amountPaise)}</td><td>${esc(r.p.status)}</td><td>${esc(ist(r.p.paidAt ?? r.p.createdAt))}</td></tr>`).join("");
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Payments report ${stamp}</title><style>@page{size:A4 landscape;margin:10mm}body{font:12px/1.4 system-ui,sans-serif;color:#111;margin:16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f1f3f7}.n{text-align:right}small{color:#666}tfoot td{font-weight:700;background:#f8f9fb}@media print{button{display:none}}</style></head><body>
<h2 style="margin:0">Payments report</h2><p style="margin:2px 0 10px;color:#555">Created ${range}${k.status ? ` | status: ${esc(k.status)}` : ""}${k.q ? ` | search: ${esc(k.q)}` : ""} | generated ${esc(ist(new Date()))}${rows.length > 2000 ? " | first 2000 rows shown, use CSV for all" : ""}</p>
<table><thead><tr><th>Invoice</th><th>Receipt</th><th>Site</th><th>Student</th><th class="n">Amount (Rs.)</th><th>Status</th><th>Date</th></tr></thead><tbody>${body}</tbody>
<tfoot><tr><td colspan="4">Collected (paid): ${counts.paid ?? 0} payments</td><td class="n">${inr(totals.paid)}</td><td colspan="2">Refunded ${inr(totals.refunded)} | Pending ${inr(totals.pending)} | Failed ${inr(totals.failed)} | Total rows ${rows.length}</td></tr></tfoot></table>
<p><button onclick="print()">Print / Save as PDF</button></p><script>addEventListener("load",function(){setTimeout(print,400)})</script></body></html>`;
    return new Response(html, { headers: DOC_HEADERS });
  }
  const csv = toCsv([...rows.map(line), totalLine, refundLine], HEAD.map((h, i) => ({ header: h, value: (r: string[]) => r[i] })));
  return csvResponse(`payments-${stamp}.csv`, csv);
});
