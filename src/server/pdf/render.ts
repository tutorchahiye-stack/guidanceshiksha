/**
 * Server-side HTML for the application form and the fee receipt (used for emails and as printable documents).
 * Self-contained: inline CSS with A4 @page rules, header + footer matching the on-screen portal documents.
 */
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { siteSettings } from "../db/schema";
import type { SiteRow } from "../services/sites";
import type { PortalPayment, PortalState } from "../services/student-portal";
import { docsFor } from "../../components/portal/utils";
import { ADMISSION_YEAR } from "../../data/programmes";

export type SiteInfo = { name: string; shortName: string; tagline: string; address: string; phone: string; email: string; domain: string };

export async function loadSiteInfo(site: SiteRow): Promise<SiteInfo> {
  const [s] = await db.select({ contact: siteSettings.contact }).from(siteSettings).where(eq(siteSettings.siteId, site.id)).limit(1);
  return {
    name: site.name, shortName: site.shortName, tagline: site.tagline ?? "", domain: site.domain,
    address: s?.contact.offices[0]?.address ?? "", phone: s?.contact.phones[0] ?? "", email: s?.contact.emails[0] ?? "",
  };
}

const esc = (v: unknown): string => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const dash = (v: unknown) => (v === undefined || v === null || v === "" ? "&mdash;" : esc(v));
const str = (a: Record<string, unknown>, k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
export const formatRupees = (paise: number): string => (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });

const CSS = `
@page{size:A4;margin:14mm 12mm 16mm}
body{font:13px/1.5 Arial,Helvetica,sans-serif;color:#1b2437;margin:0;padding:12px;background:#fff}
.af{max-width:780px;margin:0 auto}
table{border-collapse:collapse;width:100%}
.af-t td{border:1px solid #1b2437;padding:8px;vertical-align:middle}
.af-tt{text-align:center}.af-tt b{display:block;font-size:17px}.af-tt span{display:block;font-size:12px}.af-tt strong{display:block;margin-top:6px;font-size:14px;letter-spacing:.04em}
.af-meta{font-size:12px;text-align:center}
h3{font-size:13.5px;background:#eef2fa;margin:14px 0 0;padding:6px 8px;border:1px solid #cdd6e4}
.tb th,.tb td{border:1px solid #cdd6e4;padding:6px 8px;text-align:left;font-size:12.5px;vertical-align:top}.tb th{width:22%;background:#fafbfd;font-weight:600}
.ft{margin-top:18px;border-top:1px solid #cdd6e4;padding-top:8px;font-size:11.5px;color:#586277}.ft small{display:block;margin-top:6px;font-size:10.5px}
.stamp{display:inline-block;margin:14px 0;border:3px solid #1c8a3c;color:#1c8a3c;font:700 22px Arial;padding:4px 18px;transform:rotate(-6deg);letter-spacing:.1em}
`;

function head(site: SiteInfo, title: string, appNo: string, date: string): string {
  return `<table class="af-t"><tr><td style="width:90px;text-align:center"><b>${esc(site.shortName)}</b></td>
<td class="af-tt"><b>${esc(site.name)}</b>${site.tagline ? `<span>${esc(site.tagline)}</span>` : ""}<span>${esc(site.address)}</span>
<span>${esc([site.phone, site.email].filter(Boolean).join(" | "))}</span><strong>${esc(title)}</strong></td></tr>
<tr><td colspan="2" class="af-meta">Application No.: <b>${esc(appNo || "Generated after submission")}</b> &nbsp;|&nbsp; Date: <b>${esc(date)}</b></td></tr></table>`;
}
function foot(site: SiteInfo, note: string): string {
  return `<div class="ft"><em>${esc(note)}</em><br>Support: ${esc([site.phone, site.email].filter(Boolean).join(" | "))}<br>${esc(site.address)}
<small>Disclaimer: Submission of this form/payment of the application fee does not guarantee admission. Admission is subject to eligibility and the applicable University, Government and regulatory rules. Please keep this document for future reference.</small></div>`;
}
function section(title: string, rows: [string, unknown][]): string {
  const cells: string[] = [];
  for (let i = 0; i < rows.length; i += 2) {
    const a = rows[i], b = rows[i + 1];
    cells.push(`<tr><th>${esc(a[0])}</th><td>${dash(a[1])}</td>${b ? `<th>${esc(b[0])}</th><td>${dash(b[1])}</td>` : "<th></th><td></td>"}</tr>`);
  }
  return `<h3>${esc(title)}</h3><table class="tb">${cells.join("")}</table>`;
}
const wrap = (title: string, body: string) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body><div class="af">${body}</div></body></html>`;

function classRows(a: Record<string, unknown>, x: 10 | 12): [string, unknown][] {
  if (str(a, `s${x}st`) === "Appearing") {
    const rows: [string, unknown][] = [["Status", `Appearing${str(a, "ey" + x) ? ` (${str(a, "ey" + x)})` : ""}`], ["Board", str(a, "b" + x)], ["School", str(a, "s" + x)]];
    if (x === 12) rows.push(["Stream", str(a, "st12")]);
    rows.push(["School Address", str(a, "sa" + x)], ["Note", "Result awaited - marksheet to be submitted after results."]);
    return rows;
  }
  const rows: [string, unknown][] = [["Board", str(a, "b" + x)], ["Roll Number", str(a, "r" + x)], ["School", str(a, "s" + x)], ["Passing Year", str(a, "y" + x)]];
  if (x === 12) rows.push(["Stream", str(a, "st12")], ["", ""]);
  rows.push(["Marks Obtained / Total", `${str(a, "m" + x)} / ${str(a, "t" + x)}`], ["Percentage", str(a, "p" + x) ? str(a, "p" + x) + " %" : ""], ["School Address", str(a, "sa" + x)]);
  return rows;
}

export function renderApplicationHtml(site: SiteInfo, st: PortalState): string {
  const a = st.app, u = st.user;
  const docs = (a.docs ?? {}) as Record<string, { name: string; ok: boolean }>;
  const docRows = docsFor(a as never).map((d) => `<tr><th>${esc(d.label)}</th><td>${dash(docs[d.key]?.name || (d.level === "r" ? "Not uploaded" : d.level === "n" ? "Not required now" : ""))}</td><td>${docs[d.key]?.ok ? "&#10003; Checked" : "&mdash;"}</td></tr>`).join("");
  const body = head(site, `APPLICATION FORM - ADMISSION ${ADMISSION_YEAR}`, str(a, "appNo"), str(a, "date") || new Date().toLocaleDateString("en-IN"))
    + section("1. Candidate Details", [["Candidate Name", u.name], ["Date of Birth", u.dob], ["Father's Name", u.father], ["Gender", u.gender], ["Mother's Name", u.mother], ["Category", str(a, "cat")], ["Mobile No.", u.mobile], ["Email Id", u.email]])
    + section("2. Address Details", [["State", str(a, "state")], ["City", str(a, "city")], ["Pincode", str(a, "pincode")], ["Full Address", str(a, "addr")]])
    + section("3. Class 10th Details", classRows(a, 10))
    + section("4. Class 12th Details", classRows(a, 12))
    + section("5. Course Preference", [["Institution", str(a, "inst")], ["Course", str(a, "course")]])
    + `<h3>6. Documents</h3><table class="tb"><tr><th>Document</th><th>File</th><th>Status</th></tr>${docRows}</table>`
    + `<p style="margin-top:14px">I hereby declare that the information given above is true and correct to the best of my knowledge and belief.</p>`
    + foot(site, "This is a system-generated application form.");
  return wrap("Application Form", body);
}

export function renderReceiptHtml(site: SiteInfo, st: PortalState, pay: PortalPayment): string {
  const a = st.app, u = st.user;
  const when = pay.paidAt ? new Date(pay.paidAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "";
  const amount = `Rs. ${formatRupees(pay.amountPaise)}`;
  const body = head(site, "FEE PAYMENT RECEIPT", str(a, "appNo"), when)
    + section("Candidate", [["Candidate Name", u.name], ["Application No.", str(a, "appNo")], ["Course", str(a, "course")], ["Institution", str(a, "inst")], ["Mobile No.", u.mobile], ["Email Id", u.email]])
    + section("Payment Details", [["Receipt No.", pay.receiptNo], ["Invoice No.", pay.invoiceNo], ["Transaction Id", pay.txnId], ["Payment Date", when], ["Payment Mode", pay.gateway === "razorpay" ? "Online (Razorpay)" : "Online (Test gateway)"], ["Order Id", pay.orderId], ["Status", "PAID"], ["Academic Session", `${ADMISSION_YEAR} - ${String(ADMISSION_YEAR + 1).slice(2)}`]])
    + `<h3>Fee Details</h3><table class="tb"><tr><th>Registration / Application Fee</th><td>${esc(amount)}</td></tr><tr><th>Total Paid</th><td><b>${esc(amount)}</b></td></tr></table>`
    + `<div class="stamp">PAID</div>`
    + foot(site, "This is a computer-generated receipt and does not require a signature.");
  return wrap("Fee Receipt", body);
}
