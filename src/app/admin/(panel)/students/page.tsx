"use client";
import { useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { AppBadge, PayBadge, SiteBadge, siteCols, useScope } from "@/components/admin/badges";
import { api, errMsg, useApi } from "@/components/admin/api";
import { useList } from "@/components/admin/useList";
import { EmptyState, Badge, DataTable, Drawer, Field, FilterSelect, PageHeader, SearchInput, fmtDate, inrPaise, useToast, type Column } from "@/components/admin/ui";

type Student = { id: string; name: string; mobile: string; email: string | null; status: "active" | "blocked"; siteKeys: string[]; city: string | null; course: string | null; stream: string | null; verified: boolean; applications: number; createdAt: string };
type Detail = Student & {
  profiles: { siteKey: string; registeredAt: string; profile: Record<string, unknown> }[];
  applications: { id: string; siteKey: string; applicationNo: string; status: string; docs: number }[];
  payments: { id: string; siteKey: string; amountPaise: number; status: string; receiptNo: string | null }[];
};

export default function StudentsPage() {
  return <Guard feature="students"><Students /></Guard>;
}

function Students() {
  const { sites, me, can } = useAdmin();
  const L = useList<Student>("students", { sort: "createdAt" });
  const scope = useScope();
  const [openId, setOpenId] = useState<string | null>(null);
  const cities = ((L.meta?.facets ?? {}) as { cities?: string[] }).cities ?? [];

  const cols: Column<Student>[] = [
    { key: "name", header: "Student", primary: true, sortKey: "name", render: (s) => (<div><p className="font-semibold">{s.name}</p><p className="a-muted text-[12px]">{s.mobile}{s.email ? ` - ${s.email}` : ""}</p></div>) },
    { key: "sites", header: "Sites", render: (s) => <span className="flex flex-wrap gap-1">{s.siteKeys.map((x) => <SiteBadge key={x} site={x} />)}</span> },
    { key: "course", header: "Interested in", render: (s) => s.course ?? "-" },
    { key: "city", header: "City", render: (s) => s.city ?? "-" },
    { key: "apps", header: "Applications", render: (s) => s.applications },
    { key: "verified", header: "Profile", render: (s) => (s.status === "blocked" ? <Badge tone="bad">Blocked</Badge> : <Badge tone={s.verified ? "ok" : "warn"}>{s.verified ? "Verified" : "Unverified"}</Badge>) },
    { key: "createdAt", header: "Joined", sortKey: "createdAt", render: (s) => fmtDate(s.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Students" subtitle={`One shared student record across all sites${L.meta ? ` - ${L.meta.total} students` : ""}`} />
      <div className="mb-3 flex flex-wrap gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search name, phone, e-mail" />
        <FilterSelect label="City" all="All cities" value={L.filters.city ?? ""} onChange={(v) => L.setFilter("city", v)} options={cities} />
        <FilterSelect label="Status" all="Any status" value={L.filters.status ?? ""} onChange={(v) => L.setFilter("status", v)} options={[{ value: "active", label: "Active" }, { value: "blocked", label: "Blocked" }]} />
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <DataTable caption="Students" rows={L.rows} columns={siteCols(cols, scope.all)} getId={(s) => s.id} onRowClick={(s) => setOpenId(s.id)} server={L.server} empty={<EmptyState title={`No students${scope.where}`} hint={scope.all ? "Try changing the filters or search." : `Nothing for ${scope.name} with these filters. Switch the site at the top to look elsewhere.`} />} />
      <StudentDrawer id={openId} onClose={() => setOpenId(null)} canEdit={can("students", "edit")} onChanged={L.reload} />
    </>
  );
}

function StudentDrawer({ id, onClose, canEdit, onChanged }: { id: string | null; onClose: () => void; canEdit: boolean; onChanged: () => void }) {
  const toast = useToast();
  const d = useApi<Detail>(id ? `students/${id}` : null);
  const open = d.data && d.data.id === id ? d.data : null;
  const setStatus = async (status: "active" | "blocked") => {
    if (!open) return;
    if (status === "blocked" && !window.confirm(`Block ${open.name}? They are signed out and cannot log in.`)) return;
    try { await api(`students/${open.id}`, { method: "PATCH", body: { status } }); toast(status === "blocked" ? "Student blocked" : "Student unblocked"); void d.reload(); onChanged(); } catch (e) { toast(errMsg(e)); }
  };
  return (
    <Drawer open={!!id} onClose={onClose} title={open?.name ?? "Student"} subtitle={open?.mobile}
      footer={open && canEdit && <button type="button" className={`a-btn ${open.status === "active" ? "a-btn-danger" : ""}`} onClick={() => void setStatus(open.status === "active" ? "blocked" : "active")}>{open.status === "active" ? "Block student" : "Unblock student"}</button>}>
      {d.loading && !open && <p className="a-muted">Loading...</p>}
      {d.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{d.error}</p>}
      {open && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone">{open.mobile}</Field>
            <Field label="E-mail">{open.email ?? "-"}</Field>
            <Field label="City">{open.city ?? "-"}</Field>
            <Field label="Stream">{open.stream ?? "-"}</Field>
            <Field label="Joined">{fmtDate(open.createdAt)}</Field>
            <Field label="Profile">{open.status === "blocked" ? <Badge tone="bad">Blocked</Badge> : <Badge tone={open.verified ? "ok" : "warn"}>{open.verified ? "Verified" : "Unverified"}</Badge>}</Field>
          </div>
          <div>
            <h3 className="a-h2 mb-2">Registered on</h3>
            <div className="flex flex-wrap gap-2">{open.profiles.map((p) => <SiteBadge key={p.siteKey} site={p.siteKey} />)}</div>
            <p className="a-muted mt-1.5 text-[12px]">Same login works on all listed sites; one profile, shared documents.</p>
          </div>
          <div>
            <h3 className="a-h2 mb-2">Applications ({open.applications.length})</h3>
            {open.applications.length === 0 ? <p className="a-muted">No applications yet.</p> : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {open.applications.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
                    <div><p className="font-semibold">{a.applicationNo}</p><p className="a-muted text-[12px]">{a.siteKey} - {a.docs} documents</p></div>
                    <AppBadge s={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {open.payments.length > 0 && (
            <div>
              <h3 className="a-h2 mb-2">Payments</h3>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {open.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
                    <span><b>{inrPaise(p.amountPaise)}</b> <span className="a-muted text-[12px]">{p.receiptNo ?? ""}</span></span><PayBadge s={p.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
