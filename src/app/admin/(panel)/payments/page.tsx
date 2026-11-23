"use client";
import { useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { PayBadge, SiteBadge, siteCols, useScope } from "@/components/admin/badges";
import { api, errMsg, openAdminUrl, useApi } from "@/components/admin/api";
import { useList } from "@/components/admin/useList";
import { EmptyState, DataTable, Drawer, Field, FilterSelect, FormField, Icon, Modal, PageHeader, SearchInput, StatCard, fmtDateTime, inrPaise, label, useToast, type Column } from "@/components/admin/ui";

type Row = {
  id: string; siteKey: string; orderId: string; txnId: string | null; gateway: string; amountPaise: number; status: string; purpose: string; receiptNo: string | null; invoiceNo?: string | null;
  paidAt: string | null; createdAt: string; applicationNo: string | null; studentName: string | null; studentMobile: string | null; failureReason: string | null;
};
type Detail = Row & { invoice: { no: string; fy: string } | null; student: { name: string; mobile: string; email: string | null } | null; application: { applicationNo: string; status: string } | null; refund: { at: string; by: string; reason: string; reference: string | null } | null };

export default function PaymentsPage() {
  return <Guard feature="payments"><Payments /></Guard>;
}

function Payments() {
  const { can, sites, me } = useAdmin();
  const toast = useToast();
  const L = useList<Row>("payments", { sort: "createdAt" });
  const scope = useScope();
  const [openId, setOpenId] = useState<string | null>(null);
  const sums = (L.meta?.sums ?? {}) as Record<string, { paise: number; count: number }>;
  const sum = (...s: string[]) => s.reduce((t, k) => t + (sums[k]?.paise ?? 0), 0);

  const cols: Column<Row>[] = [
    { key: "id", header: "Payment", primary: true, render: (p) => (<div><p className="font-semibold">{p.studentName ?? "Unknown student"}</p><p className="a-muted text-[12px]">{p.invoiceNo ?? p.receiptNo ?? p.orderId}{p.applicationNo ? ` - ${p.applicationNo}` : ""}</p></div>) },
    { key: "site", header: "Site", render: (p) => <SiteBadge site={p.siteKey} /> },
    { key: "purpose", header: "For", sortKey: "purpose", render: (p) => label(p.purpose) },
    { key: "amount", header: "Amount", sortKey: "amountPaise", align: "right", render: (p) => <b>{inrPaise(p.amountPaise)}</b> },
    { key: "method", header: "Gateway", render: (p) => p.gateway },
    { key: "status", header: "Status", sortKey: "status", render: (p) => <PayBadge s={p.status} /> },
    { key: "at", header: "Date", sortKey: "createdAt", render: (p) => fmtDateTime(p.paidAt ?? p.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Payments" subtitle="Registration, application and scholarship test fees"
        actions={can("payments", "export") && (
          <>
            <button type="button" className="a-btn" onClick={() => { openAdminUrl("payments/export", { ...L.query, page: undefined, pageSize: undefined, format: "csv" }, true); toast("Preparing payments CSV..."); }}><Icon name="download" size={16} />CSV</button>
            <button type="button" className="a-btn" onClick={() => { openAdminUrl("payments/export", { ...L.query, page: undefined, pageSize: undefined, format: "xls" }, true); toast("Preparing Excel file..."); }}><Icon name="download" size={16} />Excel</button>
            <button type="button" className="a-btn" onClick={() => openAdminUrl("payments/export", { ...L.query, page: undefined, pageSize: undefined, format: "print" })}><Icon name="download" size={16} />PDF / Print</button>
          </>
        )} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Collected" value={inrPaise(sum("paid"))} icon="pay" hint={`${sums.paid?.count ?? 0} payments`} />
        <StatCard label="Pending" value={inrPaise(sum("pending", "created"))} />
        <StatCard label="Failed" value={inrPaise(sum("failed"))} />
        <StatCard label="Refunded" value={inrPaise(sum("refunded"))} />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search student, invoice, receipt, order, application" />
        <FilterSelect label="Status" all="All statuses" value={L.filters.status ?? ""} onChange={(v) => L.setFilter("status", v)} options={(["paid", "pending", "created", "failed", "refunded"] as const).map((s) => ({ value: s, label: label(s) }))} />
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">From</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.from ?? ""} onChange={(e) => L.setFilter("from", e.target.value)} aria-label="From date" /></label>
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">To</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.to ?? ""} onChange={(e) => L.setFilter("to", e.target.value)} aria-label="To date" /></label>
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <DataTable caption="Payments" rows={L.rows} columns={siteCols(cols, scope.all)} getId={(p) => p.id} onRowClick={(p) => setOpenId(p.id)} server={L.server} empty={<EmptyState title={`No payments${scope.where}`} hint={scope.all ? "Try changing the filters or search." : `Nothing for ${scope.name} with these filters. Switch the site at the top to look elsewhere.`} />} />
      <PayDrawer id={openId} onClose={() => setOpenId(null)} canEdit={can("payments", "edit")} onChanged={L.reload} />
    </>
  );
}

function PayDrawer({ id, onClose, canEdit, onChanged }: { id: string | null; onClose: () => void; canEdit: boolean; onChanged: () => void }) {
  const toast = useToast();
  const d = useApi<Detail>(id ? `payments/${id}` : null);
  const open = d.data && d.data.id === id ? d.data : null;
  const [refund, setRefund] = useState(false);
  const [reason, setReason] = useState("");
  const [ref, setRef] = useState("");
  const [err, setErr] = useState("");
  const resend = async () => {
    if (!open) return;
    try { await api(`payments/${open.id}/resend`, { method: "POST" }); toast("Receipt email sent"); } catch (e) { toast(errMsg(e)); }
  };
  const submit = async () => {
    if (!open) return;
    try { await api(`payments/${open.id}`, { method: "PATCH", body: { action: "refund", reason, reference: ref || undefined } }); toast("Marked as refunded"); setRefund(false); setReason(""); setRef(""); void d.reload(); onChanged(); } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <>
      <Drawer open={!!id} onClose={onClose} title={open ? inrPaise(open.amountPaise) : "Payment"} subtitle={open && `${open.receiptNo ?? open.orderId} - ${open.studentName ?? ""}`}
        footer={open && (
          <>
            {(open.status === "paid" || open.status === "refunded") && (
              <>
                <button type="button" className="a-btn" onClick={() => openAdminUrl(`payments/${open.id}/invoice`, { print: "1" })}><Icon name="download" size={16} />Download invoice PDF</button>
                <button type="button" className="a-btn" onClick={() => openAdminUrl(`payments/${open.id}/receipt`, { print: "1" })}><Icon name="download" size={16} />Download receipt</button>
                {canEdit && open.status === "paid" && <button type="button" className="a-btn" onClick={() => void resend()}>Resend email</button>}
              </>
            )}
            {canEdit && open.status === "paid" && <button type="button" className="a-btn a-btn-danger" onClick={() => setRefund(true)}>Mark refunded</button>}
          </>
        )}>
        {d.loading && !open && <p className="a-muted">Loading...</p>}
        {d.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{d.error}</p>}
        {open && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Status"><PayBadge s={open.status} /></Field>
            <Field label="Site"><SiteBadge site={open.siteKey} /></Field>
            <Field label="Purpose">{label(open.purpose)}</Field>
            <Field label="Gateway">{open.gateway}</Field>
            <Field label="Invoice no.">{open.invoice?.no ?? "-"}</Field>
            <Field label="Receipt no.">{open.receiptNo ?? "-"}</Field>
            <Field label="Order id">{open.orderId}</Field>
            <Field label="Gateway payment id">{open.txnId ?? "-"}</Field>
            <Field label="Student">{open.student ? `${open.student.name} (${open.student.mobile})` : "-"}</Field>
            <Field label="Application">{open.application?.applicationNo ?? "-"}</Field>
            <Field label="Created">{fmtDateTime(open.createdAt)}</Field>
            <Field label="Paid">{open.paidAt ? fmtDateTime(open.paidAt) : "-"}</Field>
            {open.failureReason && <Field label="Failure">{open.failureReason}</Field>}
            {open.refund && <div className="col-span-2"><Field label="Refund"><p className="a-card p-2.5" style={{ boxShadow: "none" }}>{open.refund.reason}{open.refund.reference ? ` (ref ${open.refund.reference})` : ""}<span className="a-muted block text-[12px]">{open.refund.by} - {fmtDateTime(open.refund.at)}</span></p></Field></div>}
          </div>
        )}
      </Drawer>
      <Modal open={refund} onClose={() => setRefund(false)} title="Mark as refunded" subtitle="Bookkeeping only: refund the money in the payment gateway dashboard."
        footer={<><button type="button" className="a-btn" onClick={() => setRefund(false)}>Cancel</button><button type="button" className="a-btn a-btn-danger" onClick={() => void submit()}>Mark refunded</button></>}>
        <div className="flex flex-col gap-3">
          <FormField label="Reason" error={err}>{(fid) => <textarea id={fid} className="a-textarea" value={reason} onChange={(e) => setReason(e.target.value)} />}</FormField>
          <FormField label="Gateway refund reference (optional)">{(fid) => <input id={fid} className="a-input" value={ref} onChange={(e) => setRef(e.target.value)} />}</FormField>
        </div>
      </Modal>
    </>
  );
}
