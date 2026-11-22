"use client";

import { useState, type ReactNode } from "react";
import { ADMISSION_YEAR } from "@/data/programmes";
import { apiFetch } from "./api";
import { usePortal } from "./context";
import { uiStep } from "./flow";
import { LogoImage } from "@/components/ui/LogoImage";
import { Icon } from "./Icon";
import { QrCode } from "./QrCode";
import { val, type Application, type User } from "./types";
import { docsFor, formatRupees, isAppearing, now } from "./utils";

const dash = (v?: string) => v || "—";

/** Rows of "label | value | label | value" (two pairs per row). */
export function PairRows({ items }: { items: [string, string | undefined][] }) {
  const rows: ReactNode[] = [];
  for (let i = 0; i < items.length; i += 2) {
    const [l1, v1] = items[i];
    const [l2, v2] = items[i + 1] ?? ["", ""];
    rows.push(<tr key={i}><th>{l1}</th><td>{dash(v1)}</td><th>{l2}</th><td>{l2 ? dash(v2) : ""}</td></tr>);
  }
  return <>{rows}</>;
}
export const OneRow = ({ label, value }: { label: string; value?: string }) => <tr><th>{label}</th><td colSpan={3}>{dash(value)}</td></tr>;

/** Table with a headed section; in edit mode adds the Edit link and the "details are correct" checkbox. */
export function FormSection({ title, step, edit, children }: { title: string; step?: number; edit?: boolean; children: ReactNode }) {
  return (
    <div className="af-s">
      <h3>{title}{edit && <> <a href={`#/apply/${step}`}>Edit</a></>}</h3>
      <table className="af-tb"><tbody>{children}</tbody></table>
      {edit && <label className="tc2"><input type="checkbox" className="sec-ck" /><span>I confirm that the above details are correct.</span></label>}
    </div>
  );
}

function AfHead({ a, title, photo = true }: { a: Application; title: string; photo?: boolean }) {
  const { site } = usePortal();
  const photoUrl = a.docs?.photo?.url;
  return (
    <table className="af-t">
      <tbody>
        <tr>
          <td className="af-lg"><LogoImage siteKey={site.key} name={site.name} height={44} fallback={<span className="logo">{site.shortName}</span>} /></td>
          <td className="af-tt">
            <b>{site.name}</b>
            {site.tagline && <span>{site.tagline}</span>}
            <span>{site.address}</span>
            <span>{[site.phone, site.email].filter(Boolean).join(" | ")}</span>
            <strong>{title}</strong>
          </td>
          {photo && <td className="af-ph">{photoUrl ? <img src={photoUrl} alt="Photograph" /> : <>Affix<br />passport-size<br />photograph</>}</td>}
        </tr>
        <tr><td colSpan={photo ? 3 : 2} className="af-meta">Application No.: <b>{a.appNo || "Generated after submission"}</b> &nbsp;|&nbsp; Date: <b>{a.date || now()}</b></td></tr>
      </tbody>
    </table>
  );
}

/** Professional print footer: system-generated line, support contacts, disclaimer (page number is added by @page when printing). */
function AfFoot({ note }: { note: string }) {
  const { site } = usePortal();
  return (
    <footer className="af-ft">
      <em>{note}</em>
      <span>Support: {[site.phone, site.email].filter(Boolean).join(" | ")}</span>
      <span>{site.address}</span>
      <small>Disclaimer: Submission of this form/payment of the application fee does not guarantee admission. Admission is subject to eligibility and the applicable University, Government and regulatory rules. Please keep this document for future reference.</small>
    </footer>
  );
}

const docStatus = (d?: { ok: boolean; status?: string }) =>
  !d ? "—" : d.status === "verified" ? "✓ Verified" : d.status === "rejected" ? "✗ Rejected" : d.ok ? "✓ Checked" : "Uploaded";

function ClassRows({ a, x }: { a: Application; x: 10 | 12 }) {
  if (isAppearing(a, x)) {
    const items: [string, string][] = [["Status", `Appearing${val(a, "ey" + x) ? " (" + val(a, "ey" + x) + ")" : ""}`], ["Board", val(a, "b" + x)], ["School", val(a, "s" + x)]];
    if (x === 12) items.push(["Stream", val(a, "st12")]);
    return <><PairRows items={items} /><OneRow label="School Address" value={val(a, "sa" + x)} /><OneRow label="Note" value="Result awaited - marksheet to be submitted after results." /></>;
  }
  const items: [string, string][] = [["Board", val(a, "b" + x)], ["Roll Number", val(a, "r" + x)], ["School", val(a, "s" + x)], ["Passing Year", val(a, "y" + x)]];
  if (x === 12) items.push(["Stream", val(a, "st12")], ["", ""]);
  items.push(["Marks Obtained / Total", `${val(a, "m" + x)} / ${val(a, "t" + x)}`], ["Percentage", val(a, "p" + x) ? val(a, "p" + x) + " %" : ""]);
  return <><PairRows items={items} /><OneRow label="School Address" value={val(a, "sa" + x)} /></>;
}

/** Printable / on-screen application form (also used as the review screen with `edit`). */
export function AppForm({ user: u, edit = false }: { user: User; edit?: boolean }) {
  const { site } = usePortal();
  const a = u.app;
  return (
    <div className="af">
      <AfHead a={a} title={`APPLICATION FORM – ADMISSION ${ADMISSION_YEAR}`} />
      <FormSection title="1. Candidate Details" step={uiStep("personal")} edit={edit}>
        <PairRows items={[["Candidate Name", u.name], ["Date of Birth", u.dob], ["Father's Name", u.father], ["Gender", u.gender], ["Mother's Name", u.mother], ["Category", val(a, "cat")], ["Mobile No.", u.mobile], ["Email Id", u.email]]} />
      </FormSection>
      <FormSection title="2. Address Details" step={uiStep("address")} edit={edit}>
        <PairRows items={[["State", val(a, "state")], ["City", val(a, "city")]]} />
        <PairRows items={[["Pincode", val(a, "pincode")], ["", ""]]} />
        <OneRow label="Full Address" value={val(a, "addr")} />
      </FormSection>
      <FormSection title="3. Class 10th Details" step={uiStep("academic")} edit={edit}><ClassRows a={a} x={10} /></FormSection>
      <FormSection title="4. Class 12th Details" step={uiStep("academic")} edit={edit}><ClassRows a={a} x={12} /></FormSection>
      <FormSection title="5. Course Preference" step={uiStep("course")} edit={edit}>
        <OneRow label="Department / Institution" value={val(a, "inst")} /><OneRow label="Course" value={val(a, "course")} />
      </FormSection>
      <FormSection title="6. Documents" step={uiStep("documents")} edit={edit}>
        <tr><th colSpan={2}>Document</th><th>File</th><th>Status</th></tr>
        {docsFor(a).map((d) => (
          <tr key={d.key}>
            <th colSpan={2}>{d.label}</th>
            <td>{a.docs?.[d.key]?.name || (d.level === "r" ? "Not uploaded" : d.level === "n" ? "Not required now" : "—")}</td>
            <td>{docStatus(a.docs?.[d.key])}</td>
          </tr>
        ))}
      </FormSection>
      <div className="af-dc">
        <p>I hereby declare that the information given above is true and correct to the best of my knowledge and belief. I understand that any false information may lead to cancellation of my application/admission.</p>
        <div className="af-sg">
          <span>Date: {a.date ? a.date.split(",")[0] : "__________"}</span><span>Place: __________</span>
          <span className="af-sn">{a.docs?.sign?.url && <img src={a.docs.sign.url} alt="Signature" />}Signature of Candidate</span>
        </div>
      </div>
      <AfFoot note="This is a system-generated application form." />
    </div>
  );
}

/** Fee payment receipt (real payment data). */
export function FeeSlip({ user: u }: { user: User }) {
  const a = u.app;
  const session = `${ADMISSION_YEAR} – ${String(ADMISSION_YEAR + 1).slice(2)}`;
  const amount = a.amountPaise ? formatRupees(a.amountPaise) : "—";
  return (
    <div className="af">
      <AfHead a={a} title="FEE PAYMENT RECEIPT" photo={false} />
      <FormSection title="Candidate">
        <PairRows items={[["Candidate Name", u.name], ["Application No.", a.appNo], ["Course", val(a, "course")], ["Institution", val(a, "inst")], ["Mobile No.", u.mobile], ["Email Id", u.email]]} />
      </FormSection>
      <FormSection title="Payment Details">
        <PairRows items={[["Receipt No.", a.receiptNo], ["Transaction Id", a.txn], ["Payment Date", a.date], ["Payment Mode", a.method], ["Details", a.payInfo], ["Status", a.paid ? "PAID" : "PENDING"], ["Academic Session", session], ["", ""]]} />
      </FormSection>
      <FormSection title="Fee Details">
        <tr><th colSpan={2}>Registration / Application Fee</th><td colSpan={2}>₹ {amount}</td></tr>
        <tr><th colSpan={2}>Total Paid</th><td colSpan={2}><b>₹ {amount}</b></td></tr>
      </FormSection>
      {a.paid && <div className="af-stamp" aria-label="Paid">PAID</div>}
      <div className="af-qr"><QrCode seed={a.receiptNo || a.txn || "x"} /><span>Receipt reference<br /><small>{a.receiptNo}</small></span></div>
      <AfFoot note="This is a computer-generated receipt and does not require a signature." />
    </div>
  );
}

/** Download / Email buttons for the application form or fee receipt. Email sends it to the registered email id via the server. */
export function DocActions({ kind, label, user }: { kind: "form" | "slip"; label: string; user: User }) {
  const { print, toast } = usePortal();
  const [busy, setBusy] = useState(false);
  const email = async () => {
    setBusy(true);
    try {
      const r = await apiFetch<{ to: string }>("/api/student/email-document", { method: "POST", body: { kind: kind === "slip" ? "receipt" : "profile" } });
      toast(`${label} sent to ${r.to}`);
    } catch (e) { toast(e instanceof Error ? e.message : "Could not send the email."); }
    setBusy(false);
  };
  return (
    <div className="pt-dl">
      <button className="btn" type="button" onClick={() => print(kind === "slip" ? <FeeSlip user={user} /> : <AppForm user={user} />)}><Icon name="dl" /> Download {label}</button>
      <button className="btn ghost" type="button" disabled={busy || (kind === "slip" && !user.app.paid)} onClick={email}><Icon name="mail" /> {busy ? "Sending…" : `Email ${label}`}</button>
    </div>
  );
}
