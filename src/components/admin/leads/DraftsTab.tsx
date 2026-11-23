"use client";
import { useState } from "react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { SiteBadge, siteCols, useScope } from "@/components/admin/badges";
import { api, errMsg } from "@/components/admin/api";
import { useList } from "@/components/admin/useList";
import { EmptyState, Badge, DataTable, Drawer, Field, FilterSelect, SearchInput, fmtDateTime, useToast, type Column } from "@/components/admin/ui";

export type Draft = {
  id: string; siteKey: string | null; formKey: string; name: string | null; mobile: string | null; email: string | null; lastStep: string | null; fields: Record<string, string>;
  filled: number; utmSource: string | null; utmMedium: string | null; utmCampaign: string | null; pageUrl: string | null; referrer: string | null; createdAt: string; updatedAt: string;
};
const digits = (s: string) => s.replace(/\D/g, "");
const wa = (p: string) => { const d = digits(p); return `https://wa.me/${d.length === 10 ? "91" + d : d}`; };

/** Incomplete forms: visitors who typed something but never submitted. Shows how much they filled and where they stopped. */
export function DraftsTab({ onChanged }: { onChanged: () => void }) {
  const { can } = useAdmin();
  const toast = useToast();
  const L = useList<Draft>("leads/drafts", { sort: "updatedAt" });
  const scope = useScope();
  const [open, setOpen] = useState<Draft | null>(null);
  const forms = ((L.meta?.facets ?? {}) as { forms?: string[] }).forms ?? [];

  const convert = async (d: Draft) => {
    try { await api(`leads/drafts/${d.id}/convert`, { method: "POST", body: {} }); toast("Converted to a lead"); setOpen(null); L.reload(); onChanged(); } catch (e) { toast(errMsg(e)); }
  };
  const dismiss = async (d: Draft) => {
    if (!window.confirm("Delete this incomplete form? The visitor's data is removed.")) return;
    try { await api(`leads/drafts/${d.id}`, { method: "DELETE" }); toast("Deleted"); setOpen(null); L.reload(); onChanged(); } catch (e) { toast(errMsg(e)); }
  };

  const cols: Column<Draft>[] = [
    { key: "name", header: "Visitor", primary: true, sortKey: "name", render: (d) => (<div><p className="font-semibold">{d.name || "(no name)"}</p><p className="a-muted text-[12px]">{[d.mobile, d.email].filter(Boolean).join(" - ") || "no contact yet"}</p></div>) },
    { key: "site", header: "Site", render: (d) => (d.siteKey ? <SiteBadge site={d.siteKey} /> : "-") },
    { key: "form", header: "Form", sortKey: "formKey", render: (d) => d.formKey },
    { key: "filled", header: "Filled", render: (d) => `${d.filled} field${d.filled === 1 ? "" : "s"}` },
    { key: "last", header: "Stopped at", render: (d) => d.lastStep ?? "-" },
    { key: "src", header: "Source", render: (d) => [d.utmSource, d.utmMedium, d.utmCampaign].filter(Boolean).join(" / ") || "-" },
    { key: "updatedAt", header: "Last activity", sortKey: "updatedAt", render: (d) => fmtDateTime(d.updatedAt) },
    { key: "act", header: "", hideOnCard: false, render: (d) => (
      <span className="flex gap-1" onClick={(e) => e.stopPropagation()}>
        {d.mobile && <a className="a-btn a-btn-sm" href={`tel:${digits(d.mobile)}`}>Call</a>}
        {d.mobile && <a className="a-btn a-btn-sm" href={wa(d.mobile)} target="_blank" rel="noreferrer">WhatsApp</a>}
      </span>) },
  ];

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search name, phone, e-mail" />
        <FilterSelect label="Form" all="All forms" value={L.filters.formKey ?? ""} onChange={(v) => L.setFilter("formKey", v)} options={forms} />
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">From</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.from ?? ""} onChange={(e) => L.setFilter("from", e.target.value)} aria-label="Active from" /></label>
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">To</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.to ?? ""} onChange={(e) => L.setFilter("to", e.target.value)} aria-label="Active to" /></label>
      </div>
      <p className="a-muted mb-2 text-[12.5px]">People who typed in a form but did not submit. They are kept so no enquiry is lost; call them, or convert to a lead.</p>
      {L.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <DataTable caption="Incomplete forms" rows={L.rows} columns={siteCols(cols, scope.all)} getId={(d) => d.id} onRowClick={(d) => setOpen(d)} server={L.server} empty={<EmptyState title={`No incomplete forms${scope.where}`} hint={scope.all ? "Try changing the filters or search." : `Nothing for ${scope.name} with these filters. Switch the site at the top to look elsewhere.`} />} />
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.name || "Incomplete form"} subtitle={open && `${open.formKey} - ${open.filled} fields filled`}
        footer={open && <>{can("leads", "delete") && <button type="button" className="a-btn a-btn-danger" onClick={() => void dismiss(open)}>Delete</button>}{can("leads", "create") && <button type="button" className="a-btn a-btn-primary" disabled={!open.mobile} title={open.mobile ? "" : "Needs a valid mobile number"} onClick={() => void convert(open)}>Convert to lead</button>}</>}>
        {open && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mobile">{open.mobile ?? "-"}</Field><Field label="E-mail">{open.email ?? "-"}</Field>
              <Field label="Stopped at">{open.lastStep ?? "-"}</Field><Field label="Last activity">{fmtDateTime(open.updatedAt)}</Field>
              <Field label="Source">{[open.utmSource, open.utmMedium, open.utmCampaign].filter(Boolean).join(" / ") || "-"}</Field><Field label="Referrer">{open.referrer ?? "-"}</Field>
            </div>
            {open.pageUrl && <Field label="Page"><span className="break-all">{open.pageUrl}</span></Field>}
            <div>
              <h3 className="a-h2 mb-2">What they typed <Badge>{open.filled}</Badge></h3>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {Object.entries(open.fields).map(([k, v]) => <li key={k} className="rounded-lg p-2" style={{ background: "var(--a-surface2)" }}><b>{k}</b>: {v || "-"}</li>)}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
