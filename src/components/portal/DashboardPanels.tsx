"use client";

import { useState, type ReactNode } from "react";
import { apiFetch } from "./api";
import { ADMISSION_YEAR } from "@/data/programmes";
import { AppForm, DocActions, FeeSlip, PairRows } from "./AppForm";
import { BADGE_TEXT } from "./constants";
import { docsFor, formatRupees, relativeTime } from "./utils";
import { usePortal } from "./context";
import { useDocPreview } from "./DocPreview";
import { Field, FormError, PasswordFields, onFormSubmit } from "./fields";
import { resumeRoute } from "./flow";
import { Icon } from "./Icon";
import { val, type PortalNotice, type User } from "./types";

/* Figures under the "Sample data" tag (admitted-student panels: fees, results, fines) are still placeholders; everything else is real server data. */

export type PanelProps = { user: User; adm: boolean; years: number };

const SampleTag = () => <span className="pt-sample">Sample data</span>;
export const PanelTitle = ({ title, adm }: { title: string; adm: boolean }) => <div className="pt-h"><h2>{title}</h2>{adm && <SampleTag />}</div>;
const Pad = ({ children }: { children: ReactNode }) => <div className="pt-pad">{children}</div>;
const Status = ({ s }: { s: string }) => <em className={`bd ${s === "Paid" || s === "Declared" ? "ok" : "o"}`}>{s}</em>;

/** Responsive table (turns into stacked cards on phones). */
function DataTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="tbw">
      <table className="tbl rt">
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={head[j]}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function PayNow() {
  const { toast } = usePortal();
  return <button type="button" className="btn pt-sm" onClick={() => toast("Demo – payment gateway not connected.")}>Pay Now</button>;
}

const dateOf = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });

function NoticeModal({ n }: { n: PortalNotice }) {
  return (
    <>
      <div className="fh"><span className="ib"><Icon name="bell" /></span><div><h3 style={{ fontSize: 18 }}>{n.title}</h3><small>{dateOf(n.publishedAt)} · {n.category}</small></div></div>
      {n.summary ? <p>{n.summary}</p> : null}
      {n.url && <p style={{ marginTop: 10 }}><a className="btn ghost pt-sm" href={n.url} target="_blank" rel="noopener noreferrer">Open notice</a></p>}
    </>
  );
}

/** Application status tracker, quick actions, exam tile (JEE / CUET) and notices shown on the dashboard home. */
function HomeExtras({ user: u }: { user: User }) {
  const { site, print } = usePortal();
  const a = u.app;
  const steps = [["Registered", true], ["Application filled", !!a.confirmed || !!a.paid], ["Fee paid", !!a.paid], ["Documents verified", !!a.verified], ["Admitted", !!a.admitted]] as const;
  const now = steps.findIndex(([, d]) => !d);
  const exam = site.key === "jee" || site.key === "cuet";
  const rejected = a.status === "rejected";
  return (
    <Pad>
      <ol className="pt-trk" aria-label="Application progress">
        {steps.map(([t, d], i) => <li key={t} className={d ? "done" : i === now ? "now" : ""}>{t}</li>)}
      </ol>
      <p className="pt-note">Current status: <b>{a.statusLabel ?? "New"}</b>{a.remarks ? ` – ${a.remarks}` : ""}{rejected ? ". Please contact support for details." : ""}</p>
      <div className="pt-qa">
        <button type="button" className="btn" onClick={() => print(<AppForm user={u} />)}><Icon name="dl" /> Download Form</button>
        <button type="button" className="btn ghost" disabled={!a.paid} onClick={() => print(<FeeSlip user={u} />)}><Icon name="dl" /> Fee Receipt</button>
        <a className="btn ghost" href={a.paid ? "#/dashboard/profile" : `#/${resumeRoute(u)}`}><Icon name="user" /> Edit Profile</a>
        <a className="btn ghost" href={site.email ? `mailto:${site.email}` : "#/dashboard/notice"}><Icon name="mail" /> Contact Support</a>
      </div>
      {exam && (
        <div className="card pt-msg" style={{ marginBottom: 14 }}>
          <h3>Admit Card, Syllabus &amp; Result</h3>
          <p>
            {a.admitCard ? "Your admit card is available. " : "Your admit card will appear here when released. "}
            {a.result ? <>Result: <b>{a.result}</b>.</> : "Your result will appear here when released."}
          </p>
          <div className="pt-qa" style={{ marginBottom: 0 }}>
            {a.admitCard ? <a className="btn" href={a.admitCard} target="_blank" rel="noopener noreferrer">Admit Card</a> : <a className="btn" href="/portal/admit-card">Admit Card</a>}
            <a className="btn ghost" href="/portal/syllabus">Exam Pattern &amp; Syllabus</a>
            <a className="btn ghost" href="/portal/result">Result</a>
          </div>
        </div>
      )}
      <div className="card pt-msg">
        <h3>Notices</h3>
        {u.notices.length === 0 ? <p>No notices at the moment.</p> : (
          <ul className="pt-ntc">{u.notices.slice(0, 4).map((n) => <li key={n.id}><span>{n.title} <em className="bd o">{n.category}</em></span><small>{relativeTime(n.publishedAt)}</small></li>)}</ul>
        )}
      </div>
    </Pad>
  );
}

export function HomePanel({ user: u, adm, years }: PanelProps) {
  const a = u.app;
  const docs = Object.keys(a.docs || {}).length;
  const dueN = Math.max(0, years - 1);
  if (adm) {
    return (
      <>
        <PanelTitle title="Student Dashboard" adm={adm} />
        <div className="tiles">
          <div className="tile t1"><span>Enrolment No.</span><b>{a.enrol}</b></div>
          <div className="tile t2"><span>Fee Due</span><b>{dueN} item{dueN === 1 ? "" : "s"}</b></div>
          <div className="tile t3"><span>Course Year</span><b>1 of {years}</b></div>
          <div className="tile t4"><span>New Notices</span><b>{u.notices.length}</b></div>
        </div>
        <HomeExtras user={u} />
      </>
    );
  }
  return (
    <>
      <PanelTitle title="Application Status" adm={adm} />
      <div className="tiles">
        <div className="tile t1"><span>Application</span><b>{a.paid || a.confirmed ? "Submitted" : "Incomplete"}</b></div>
        <div className="tile t2"><span>Fee Payment</span><b>{a.paid ? "Paid" : "Pending"}</b></div>
        <div className="tile t3"><span>Documents</span><b>{docs}</b></div>
        <div className="tile t4"><span>Application No.</span><b>{a.appNo || "—"}</b></div>
      </div>
      <Pad>
        <div className="card pt-msg">
          <h3>Important Message</h3>
          <p>{a.paid ? "Your application has been received. Updates will be sent to your registered email and mobile." : a.confirmed ? "Your application is submitted. Please pay the registration fee to complete it." : "Your application is incomplete. Please complete it to submit."}</p>
          {!a.paid && <a className="btn" href={a.confirmed ? "#/payment" : `#/${resumeRoute(u)}`}>{a.confirmed ? "Pay Registration Fee" : "Complete Application"}</a>}
        </div>
      </Pad>
      <HomeExtras user={u} />
    </>
  );
}

export function ProfilePanel({ user, adm }: PanelProps) {
  return (
    <>
      <PanelTitle title="Candidate Profile" adm={adm} />
      <Pad><DocActions kind="form" label="Profile" user={user} /><div className="af-w"><AppForm user={user} /></div></Pad>
    </>
  );
}

const DOC_STATUS: Record<string, [string, string]> = { verified: ["ok", "Verified"], rejected: ["r", "Rejected"], pending: ["o", "Pending verification"] };

export function DocsPanel({ user: u, adm }: PanelProps) {
  const preview = useDocPreview();
  const a = u.app;
  return (
    <>
      <PanelTitle title={adm ? "Documents" : "Uploaded Documents"} adm={adm} />
      <DataTable head={["Document", "File", "Status", ""]} rows={docsFor(a).map((def) => {
        const d = a.docs?.[def.key];
        const [cls, text] = DOC_STATUS[d?.status ?? "pending"] ?? DOC_STATUS.pending;
        return [
          <>{def.label} <em className={`bd ${def.level}`}>{BADGE_TEXT[def.level]}</em></>,
          d?.name || "—",
          d ? <><em className={`bd ${cls}`}>{text}</em>{d.remarks ? <small style={{ display: "block" }}>{d.remarks}</small> : null}</> : "—",
          d ? <button type="button" className="btn ghost pt-sm" onClick={() => preview(a.docs ?? {}, def.key)}><Icon name="eye" /> Preview</button> : "",
        ];
      })} />
    </>
  );
}

export function FeeReceiptPanel({ user: u, adm }: PanelProps) {
  return (
    <>
      <PanelTitle title="Fee Payment Details" adm={adm} />
      <Pad>
        {u.payments.length > 0 && (
          <DataTable head={["Receipt", "Date", "Amount", "Status"]} rows={u.payments.map((p) => [
            p.receiptNo || "—",
            new Date(p.paidAt ?? p.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
            `₹ ${formatRupees(p.amountPaise)}`,
            <Status key={p.id} s={p.status === "paid" ? "Paid" : p.status === "failed" ? "Failed" : "Pending"} />,
          ])} />
        )}
        {u.app.paid ? <><DocActions kind="slip" label="Fee Receipt" user={u} /><div className="af-w"><FeeSlip user={u} /></div></> : <p>No payment made yet. {u.app.confirmed && <a href="#/payment">Pay now</a>}</p>}
      </Pad>
    </>
  );
}

export function PasswordPanel({ adm }: PanelProps) {
  const { toast } = usePortal();
  const [error, setError] = useState("");
  const submit = onFormSubmit(async (d, form) => {
    if (d.pw !== d.pw2) { setError("Passwords do not match."); return; }
    setError("");
    try {
      await apiFetch("/api/student/change-password", { method: "POST", body: { current: d.old, password: d.pw } });
      toast("Password updated."); form.reset();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update the password."); }
  });
  return (
    <>
      <PanelTitle title="Change Password" adm={adm} />
      <Pad>
        <form className="enq nolead" onSubmit={submit} style={{ maxWidth: 420 }}>
          <Field name="old" label="Current Password" type="password" icon="lock" full />
          <PasswordFields full />
          <button className="btn full" type="submit">Update Password</button>
          <FormError text={error} />
        </form>
      </Pad>
    </>
  );
}

export function NoticesPanel({ user: u, adm }: PanelProps) {
  const { openModal } = usePortal();
  return (
    <>
      <PanelTitle title="Notices" adm={adm} />
      <Pad>
        {u.notices.length === 0 ? <p>No notices at the moment.</p> : (
          <ul className="pt-nl">
            {u.notices.map((n) => (
              <li key={n.id}>
                <Icon name="bell" />
                <span><b>{n.title}</b><small>{relativeTime(n.publishedAt)}</small></span>
                <em className={`bd ${/fee/i.test(n.category) ? "r" : /exam/i.test(n.category) ? "c" : "o"}`}>{n.category}</em>
                <button type="button" className="btn ghost pt-sm" onClick={() => openModal(<NoticeModal n={n} />)}>View</button>
              </li>
            ))}
          </ul>
        )}
      </Pad>
    </>
  );
}

export function CoursePanel({ user: u, adm, years }: PanelProps) {
  const a = u.app;
  return (
    <>
      <PanelTitle title="Course & Enrolment" adm={adm} />
      <Pad>
        <table className="af-tb"><tbody>
          <PairRows items={[["Enrolment No.", a.enrol], ["Course", val(a, "course")], ["Institution", val(a, "inst")], ["Duration", years + " Years"], ["Session", `${ADMISSION_YEAR} – ${ADMISSION_YEAR + years}`], ["Current Year", "Year 1"]]} />
        </tbody></table>
      </Pad>
    </>
  );
}

export function FeesPanel({ user: u, adm, years }: PanelProps) {
  return (
    <>
      <PanelTitle title="Fee Payment" adm={adm} />
      <DataTable head={["Fee", "Amount", "Due", "Status", ""]} rows={[...Array(years)].map((_, i) => [
        `Year ${i + 1} Tuition & Fees`, "₹ XXX", i ? "Next session" : "At admission", <Status key="s" s={i ? "Due" : "Paid"} />, i ? <PayNow key="p" /> : "—",
      ])} />
      <Pad>
        <p className="pt-note">Fee for each year and any other course-related payments will appear here.</p>
        {u.app.paid && <DocActions kind="slip" label="Admission Fee Receipt" user={u} />}
      </Pad>
    </>
  );
}

export function ResultsPanel({ adm, years }: PanelProps) {
  return (
    <>
      <PanelTitle title="Results" adm={adm} />
      <DataTable head={["Semester", "Examination", "Status", "Result"]} rows={[...Array(years * 2)].map((_, i) => [
        `Semester ${i + 1}`, i ? "Upcoming" : "Regular", <Status key="s" s={i ? "Awaited" : "Declared"} />, i ? "—" : <button key="r" type="button" className="btn ghost pt-sm">View Result</button>,
      ])} />
    </>
  );
}

export function FinesPanel({ adm }: PanelProps) {
  return (
    <>
      <PanelTitle title="Fines & Dues" adm={adm} />
      <DataTable head={["Description", "Amount", "Status", ""]} rows={[
        ["Library fine (sample)", "₹ XXX", <Status key="a" s="Due" />, <PayNow key="b" />],
        ["Late fee – Year 2 (sample)", "₹ XXX", <Status key="c" s="Due" />, <PayNow key="d" />],
      ]} />
      <Pad><p className="pt-note">Any fine or due raised against the student will be listed here.</p></Pad>
    </>
  );
}

