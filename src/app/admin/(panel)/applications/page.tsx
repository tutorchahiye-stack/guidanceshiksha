"use client";
import { useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { APP_FLOW, APP_LABEL, AppBadge, DocBadge, SiteBadge, siteCols, useScope } from "@/components/admin/badges";
import { api, errMsg, openAdminUrl, useApi } from "@/components/admin/api";
import { useList } from "@/components/admin/useList";
import { EmptyState, DataTable, Drawer, Field, FilterSelect, FormField, Icon, Modal, PageHeader, SearchInput, fmtDate, fmtDateTime, inrPaise, useToast, type Column } from "@/components/admin/ui";
import { PayBadge } from "@/components/admin/badges";

type Row = {
  id: string; siteKey: string; applicationNo: string; status: string; currentStep: number; courseChoices: string[]; collegeChoices: string[]; updatedAt: string; submittedAt: string | null;
  studentName: string; studentMobile: string; docsTotal: number; docsVerified: number;
};
type Doc = { id: string; type: string; fileName: string | null; mimeType: string | null; sizeBytes: number | null; status: string; remarks: string | null; verifiedAt: string | null };
type Detail = Row & {
  student: { name: string; mobile: string; email: string | null } | null; assigneeName: string | null; assignedTo: string | null; remarks: string | null; canEdit: boolean;
  documents: Doc[]; payments: { id: string; amountPaise: number; status: string; receiptNo: string | null; invoiceNo?: string | null; txnId?: string | null; orderId?: string; paidAt: string | null }[];
  stepData: Record<string, unknown> & { adminFields?: Record<string, string | number | boolean> };
};

export default function ApplicationsPage() {
  return <Guard feature="applications"><Apps /></Guard>;
}

const NEXT: Record<string, string | null> = { new: "docs_pending", docs_pending: "verified", verified: "payment_done", payment_done: "admitted", admitted: null, rejected: "new" };
/** Admin-managed fields per site (application / admit card / result). */
const EXTRA_FIELDS: { key: string; label: string; type?: string }[] = [
  { key: "examApplicationNo", label: "Exam application no." }, { key: "admitCardUrl", label: "Admit card URL", type: "url" }, { key: "examDate", label: "Exam date", type: "date" },
  { key: "examCentre", label: "Exam centre" }, { key: "resultStatus", label: "Result" }, { key: "score", label: "Score" }, { key: "rank", label: "Rank" }, { key: "scholarshipPercent", label: "Scholarship %" },
];

function Apps() {
  const { can, sites, me } = useAdmin();
  const [view, setView] = useState<"pipeline" | "table">("pipeline");
  const L = useList<Row>("applications", { sort: "updatedAt", pageSize: view === "pipeline" ? 100 : 25 });
  const scope = useScope();
  const [openId, setOpenId] = useState<string | null>(null);
  const counts = ((L.meta?.statusCounts ?? {}) as Record<string, number>);

  const cols: Column<Row>[] = [
    { key: "student", header: "Applicant", primary: true, sortKey: "studentName", render: (a) => (<div><p className="font-semibold">{a.studentName}</p><p className="a-muted text-[12px]">{a.applicationNo} - {a.studentMobile}</p></div>) },
    { key: "site", header: "Site", render: (a) => <SiteBadge site={a.siteKey} /> },
    { key: "course", header: "Course", render: (a) => a.courseChoices[0] ?? "-" },
    { key: "college", header: "College", render: (a) => a.collegeChoices[0] ?? "-" },
    { key: "status", header: "Status", sortKey: "status", render: (a) => <AppBadge s={a.status} /> },
    { key: "docs", header: "Docs", render: (a) => `${a.docsVerified}/${a.docsTotal} verified` },
    { key: "updatedAt", header: "Updated", sortKey: "updatedAt", render: (a) => fmtDate(a.updatedAt) },
  ];

  return (
    <>
      <PageHeader title="Registrations & Applications" subtitle="New → Docs pending → Verified → Payment done → Admitted / Rejected"
        actions={<>
          {can("applications", "export") && <button type="button" className="a-btn" onClick={() => openAdminUrl("applications/export", { ...L.query, page: undefined, pageSize: undefined }, true)}><Icon name="download" size={16} />Export CSV</button>}
          <div className="flex rounded-lg border p-0.5" style={{ borderColor: "var(--a-border)" }} role="group" aria-label="View">
            {(["pipeline", "table"] as const).map((v) => (
              <button key={v} type="button" className="a-btn a-btn-sm a-btn-ghost" aria-pressed={view === v} style={view === v ? { background: "var(--a-accent-soft)", color: "var(--a-accent)" } : undefined} onClick={() => setView(v)}>{v === "pipeline" ? "Pipeline" : "Table"}</button>
            ))}
          </div></>
        } />
      <div className="mb-3 flex flex-wrap gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search applicant, application no., mobile" />
        {view === "table" && <FilterSelect label="Status" all="All statuses" value={L.filters.status ?? ""} onChange={(v) => L.setFilter("status", v)} options={APP_FLOW.map((s) => ({ value: s, label: APP_LABEL[s] }))} />}
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}

      {view === "table" ? (
        <DataTable caption="Applications" rows={L.rows} columns={siteCols(cols, scope.all)} getId={(a) => a.id} onRowClick={(a) => setOpenId(a.id)} server={L.server} empty={<EmptyState title={`No applications${scope.where}`} hint={scope.all ? "Try changing the filters or search." : `Nothing for ${scope.name} with these filters. Switch the site at the top to look elsewhere.`} />} />
      ) : (
        <>
          <div className="a-kanban" role="list" aria-label="Application pipeline">
            {APP_FLOW.map((st) => {
              const col = L.rows.filter((a) => a.status === st);
              return (
                <section key={st} className="a-kcol" role="listitem" aria-label={APP_LABEL[st]}>
                  <div className="mb-2 flex items-center justify-between px-1"><AppBadge s={st} /><span className="a-muted text-[12px]">{counts[st] ?? 0}</span></div>
                  <div className="flex flex-col gap-2">
                    {col.length === 0 && <p className="a-muted px-1 py-3 text-center text-[12px]">{L.loading ? "Loading..." : "Empty"}</p>}
                    {col.map((a) => (
                      <button key={a.id} type="button" className="a-kcard" onClick={() => setOpenId(a.id)}>
                        <p className="font-semibold">{a.studentName}</p>
                        <p className="a-muted text-[12px]">{a.applicationNo}{a.collegeChoices[0] ? ` - ${a.collegeChoices[0]}` : ""}</p>
                        <div className="mt-2 flex items-center justify-between"><SiteBadge site={a.siteKey} /><span className="a-muted text-[11.5px]">{a.docsVerified}/{a.docsTotal} docs</span></div>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
          {(L.meta?.total ?? 0) > L.rows.length && <p className="a-muted mt-2 text-[12px]">Showing the latest {L.rows.length} of {L.meta?.total}. Use search or the Table view to find older applications.</p>}
        </>
      )}
      <AppDrawer id={openId} onClose={() => setOpenId(null)} onChanged={L.reload} canEdit={can("applications", "edit")} />
    </>
  );
}

function AppDrawer({ id, onClose, onChanged, canEdit }: { id: string | null; onClose: () => void; onChanged: () => void; canEdit: boolean }) {
  const { user, can } = useAdmin();
  const toast = useToast();
  const d = useApi<Detail>(id ? `applications/${id}` : null);
  const open = d.data && d.data.id === id ? d.data : null;
  const [statusModal, setStatusModal] = useState<{ to: string } | null>(null);
  const [docModal, setDocModal] = useState<Doc | null>(null);
  const [extra, setExtra] = useState<Record<string, string> | null>(null);
  const refresh = () => { void d.reload(); onChanged(); };

  const viewDoc = async (doc: Doc, download = false) => {
    if (!open) return;
    try {
      const r = await api<{ url: string }>(`applications/${open.id}/documents/${doc.id}`);
      const url = download ? r.data.url + (r.data.url.includes("?") ? "&" : "?") + "download=1" : r.data.url;
      window.open(url, "_blank", "noopener");
    } catch (e) { toast(errMsg(e)); }
  };
  const verify = async (doc: Doc) => {
    if (!open) return;
    try { await api(`applications/${open.id}/documents/${doc.id}`, { method: "PATCH", body: { status: "verified" } }); toast(`${doc.type} verified`); refresh(); } catch (e) { toast(errMsg(e)); }
  };
  const saveExtra = async () => {
    if (!open || !extra) return;
    try { await api(`applications/${open.id}`, { method: "PATCH", body: { adminFields: Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, v === "" ? null : v])) } }); toast("Application fields saved"); setExtra(null); refresh(); } catch (e) { toast(errMsg(e)); }
  };
  const next = open ? NEXT[open.status] : null;
  const admin = open?.stepData.adminFields ?? {};

  return (
    <>
      <Drawer open={!!id} onClose={onClose} title={open?.studentName ?? "Application"} subtitle={open && `${open.applicationNo} - ${open.siteKey}`}
        footer={open && canEdit && (
          <>
            {open.status !== "rejected" && open.status !== "admitted" && <button type="button" className="a-btn a-btn-danger" onClick={() => setStatusModal({ to: "rejected" })}>Reject</button>}
            {next && <button type="button" className="a-btn a-btn-primary" onClick={() => setStatusModal({ to: next })}>{open.status === "rejected" ? "Reopen as New" : `Move to ${APP_LABEL[next]}`}</button>}
          </>
        )}>
        {d.loading && !open && <p className="a-muted">Loading...</p>}
        {d.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{d.error}</p>}
        {open && (
          <div className="flex flex-col gap-4">
            <ol className="m-0 flex list-none flex-wrap gap-1 p-0" aria-label="Workflow">
              {APP_FLOW.slice(0, 5).map((s, i) => {
                const cur = APP_FLOW.indexOf(open.status as (typeof APP_FLOW)[number]);
                const done = open.status !== "rejected" && i <= cur;
                return <li key={s} className="a-badge" data-tone={done ? "accent" : undefined} aria-current={s === open.status ? "step" : undefined}>{done && <Icon name="check" size={12} />}{APP_LABEL[s]}</li>;
              })}
              {open.status === "rejected" && <li className="a-badge" data-tone="bad">Rejected</li>}
            </ol>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone">{open.student?.mobile ?? "-"}</Field>
              <Field label="E-mail">{open.student?.email ?? "-"}</Field>
              <Field label="Class 10 / 12">{String(open.stepData.s10st ?? "-")} / {String(open.stepData.s12st ?? "-")}</Field>
              <Field label="Course choices">{open.courseChoices.join(", ") || "-"}</Field>
              <Field label="College choices">{open.collegeChoices.join(", ") || "-"}</Field>
              <Field label="Status"><AppBadge s={open.status} /></Field>
              <Field label="Submitted">{open.submittedAt ? fmtDateTime(open.submittedAt) : "Not yet"}</Field>
              <Field label="Updated">{fmtDate(open.updatedAt)}</Field>
            </div>
            {open.remarks && <Field label="Remarks"><p className="a-card p-2.5" style={{ boxShadow: "none" }}>{open.remarks}</p></Field>}

            <div>
              <h3 className="a-h2 mb-2">Documents</h3>
              {open.documents.length === 0 && <p className="a-muted">No documents uploaded.</p>}
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {open.documents.map((doc) => (
                  <li key={doc.id} className="flex flex-wrap items-center gap-2 rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
                    <span className="min-w-0 flex-1 basis-36"><span className="block font-medium">{doc.type}</span><span className="a-muted block truncate text-[12px]">{doc.fileName}{doc.remarks ? ` - ${doc.remarks}` : ""}</span></span>
                    <DocBadge s={doc.status} />
                    <span className="flex flex-wrap gap-1">
                      <button type="button" className="a-btn a-btn-sm" onClick={() => void viewDoc(doc)}>View</button>
                      <button type="button" className="a-btn a-btn-sm" onClick={() => void viewDoc(doc, true)} aria-label={`Download ${doc.type}`}><Icon name="download" size={14} /></button>
                      {canEdit && <button type="button" className="a-btn a-btn-sm" disabled={doc.status === "verified"} onClick={() => void verify(doc)}>Verify</button>}
                      {canEdit && <button type="button" className="a-btn a-btn-sm a-btn-danger" disabled={doc.status === "rejected"} onClick={() => setDocModal(doc)}>Reject</button>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between"><h3 className="a-h2">Application / admit card / result</h3>
                {canEdit && !extra && <button type="button" className="a-btn a-btn-sm" onClick={() => setExtra(Object.fromEntries(EXTRA_FIELDS.map((f) => [f.key, String(admin[f.key] ?? "")])))}>Edit</button>}
              </div>
              {extra ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {EXTRA_FIELDS.map((f) => <FormField key={f.key} label={f.label}>{(fid) => <input id={fid} className="a-input" type={f.type ?? "text"} value={extra[f.key] ?? ""} onChange={(e) => setExtra({ ...extra, [f.key]: e.target.value })} />}</FormField>)}
                  <div className="flex gap-2 sm:col-span-2"><button type="button" className="a-btn a-btn-primary" onClick={() => void saveExtra()}>Save fields</button><button type="button" className="a-btn" onClick={() => setExtra(null)}>Cancel</button></div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">{EXTRA_FIELDS.filter((f) => admin[f.key] !== undefined).map((f) => <Field key={f.key} label={f.label}>{String(admin[f.key])}</Field>)}
                  {Object.keys(admin).length === 0 && <p className="a-muted col-span-2">Nothing set yet.</p>}</div>
              )}
            </div>

            {open.payments.length > 0 && (
              <div>
                <h3 className="a-h2 mb-2">Payments</h3>
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {open.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
                      <span><b>{inrPaise(p.amountPaise)}</b> <span className="a-muted text-[12px]">{p.invoiceNo ?? p.receiptNo ?? ""}{p.txnId ? ` - ${p.txnId}` : ""}</span></span>
                      <span className="flex items-center gap-2"><PayBadge s={p.status} />
                        {can("payments", "view") && (p.status === "paid" || p.status === "refunded") && (<>
                          <button type="button" className="a-btn a-btn-sm" onClick={() => openAdminUrl(`payments/${p.id}/invoice`, { print: "1" })}>Invoice</button>
                          <button type="button" className="a-btn a-btn-sm" onClick={() => openAdminUrl(`payments/${p.id}/receipt`, { print: "1" })}>Receipt</button></>)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {open && statusModal && <StatusModal app={open} to={statusModal.to} isSuper={user.isSuperAdmin} onClose={() => setStatusModal(null)} onDone={() => { setStatusModal(null); refresh(); }} />}
      {open && docModal && <RejectDoc appId={open.id} doc={docModal} onClose={() => setDocModal(null)} onDone={() => { setDocModal(null); refresh(); }} />}
    </>
  );
}

function StatusModal({ app, to, isSuper, onClose, onDone }: { app: Detail; to: string; isSuper: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [remarks, setRemarks] = useState("");
  const [notify, setNotify] = useState(false);
  const [force, setForce] = useState(false);
  const [err, setErr] = useState("");
  const needsRemark = to === "rejected";
  const submit = async () => {
    if (needsRemark && !remarks.trim()) return setErr("Add a remark explaining the rejection.");
    try {
      const r = await api<{ emailed: boolean }>(`applications/${app.id}/status`, { body: { status: to, remarks: remarks.trim() || undefined, notify, force: force || undefined } });
      toast(`Moved to ${APP_LABEL[to]}${r.data.emailed ? " and e-mailed the student" : ""}`);
      onDone();
    } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <Modal open onClose={onClose} title={`Move to ${APP_LABEL[to]}`} subtitle={`${app.applicationNo} - ${app.studentName}`}
      footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="button" className={`a-btn ${needsRemark ? "a-btn-danger" : "a-btn-primary"}`} onClick={() => void submit()}>{needsRemark ? "Reject application" : "Confirm"}</button></>}>
      <div className="flex flex-col gap-3">
        <FormField label={needsRemark ? "Remarks (required)" : "Remarks (optional)"} error={err}>{(id) => <textarea id={id} className="a-textarea" value={remarks} onChange={(e) => setRemarks(e.target.value)} />}</FormField>
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" checked={notify} disabled={!app.student?.email} onChange={(e) => setNotify(e.target.checked)} />E-mail the student about this change{!app.student?.email && " (no e-mail on file)"}</label>
        {isSuper && <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" checked={force} onChange={(e) => setForce(e.target.checked)} />Skip workflow validation (Super Admin)</label>}
      </div>
    </Modal>
  );
}

function RejectDoc({ appId, doc, onClose, onDone }: { appId: string; doc: Doc; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(true);
  const [err, setErr] = useState("");
  const submit = async () => {
    if (!reason.trim()) return setErr("Give a reason so the student can re-upload.");
    try {
      const r = await api<{ emailed: boolean }>(`applications/${appId}/documents/${doc.id}`, { method: "PATCH", body: { status: "rejected", remarks: reason.trim(), notify } });
      toast(`${doc.type} rejected${r.data.emailed ? " and student e-mailed" : ""}`);
      onDone();
    } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <Modal open onClose={onClose} title={`Reject ${doc.type}`} footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="button" className="a-btn a-btn-danger" onClick={() => void submit()}>Reject document</button></>}>
      <div className="flex flex-col gap-3">
        <FormField label="Reason (shown to the student)" error={err}>{(id) => <textarea id={id} className="a-textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Photo is blurry, please upload a clear scan." />}</FormField>
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" checked={notify} onChange={(e) => setNotify(e.target.checked)} />E-mail the student</label>
      </div>
    </Modal>
  );
}
