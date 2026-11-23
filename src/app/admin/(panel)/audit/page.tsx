"use client";
import { useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { SiteBadge, siteCols, useScope } from "@/components/admin/badges";
import { useList } from "@/components/admin/useList";
import { EmptyState, Badge, DataTable, Drawer, Field, FilterSelect, PageHeader, SearchInput, fmtDateTime, label, type Column } from "@/components/admin/ui";

type Entry = { id: string; at: string; actorType: string; userEmail: string | null; siteKey: string | null; action: string; entity: string | null; entityId: string | null; before: unknown; after: unknown; ip: string | null; userAgent: string | null; requestId: string | null };

export default function AuditPage() {
  return <Guard feature="audit"><Audit /></Guard>;
}

const tone = (a: string) => (a.includes("delete") ? "bad" : a.includes("create") || a.includes("login") ? "ok" : a.includes("failed") ? "warn" : "info");

function Audit() {
  const { sites, me } = useAdmin();
  const L = useList<Entry>("audit", { sort: "at", pageSize: 30 });
  const scope = useScope();
  const [open, setOpen] = useState<Entry | null>(null);
  const entities = ((L.meta?.facets ?? {}) as { entities?: string[] }).entities ?? [];

  const cols: Column<Entry>[] = [
    { key: "at", header: "When", sortKey: "at", render: (e) => fmtDateTime(e.at) },
    { key: "user", header: "Who", primary: true, sortKey: "userEmail", render: (e) => e.userEmail ?? (e.actorType === "system" ? "System" : "Anonymous") },
    { key: "action", header: "Action", sortKey: "action", render: (e) => <Badge tone={tone(e.action) as "ok" | "bad" | "warn" | "info"}>{e.action}</Badge> },
    { key: "entity", header: "Item", render: (e) => (e.entity ? `${label(e.entity)}${e.entityId ? ` ${e.entityId.slice(0, 8)}` : ""}` : "-") },
    { key: "site", header: "Site", render: (e) => (e.siteKey ? <SiteBadge site={e.siteKey} /> : <span className="a-muted">-</span>) },
    { key: "ip", header: "IP", hideOnCard: true, render: (e) => e.ip ?? "-" },
  ];

  return (
    <>
      <PageHeader title="Activity Log" subtitle="Every change made in the admin panel" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search action, user, item" />
        <FilterSelect label="Item type" all="All items" value={L.filters.entity ?? ""} onChange={(v) => L.setFilter("entity", v)} options={entities} />
        <input className="a-input" style={{ width: 170 }} aria-label="User e-mail" placeholder="User e-mail" value={L.filters.user ?? ""} onChange={(e) => L.setFilter("user", e.target.value)} />
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">From</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.from ?? ""} onChange={(e) => L.setFilter("from", e.target.value)} /></label>
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">To</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.to ?? ""} onChange={(e) => L.setFilter("to", e.target.value)} /></label>
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <DataTable caption="Activity log" rows={L.rows} columns={siteCols(cols, scope.all)} getId={(e) => e.id} onRowClick={setOpen} server={L.server} empty={<EmptyState title={`No activity${scope.where}`} hint={scope.all ? "Try changing the filters or search." : `Nothing for ${scope.name} with these filters. Switch the site at the top to look elsewhere.`} />} />
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.action ?? ""} subtitle={open && `${open.userEmail ?? "system"} - ${fmtDateTime(open.at)}`}>
        {open && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Item">{open.entity ?? "-"} {open.entityId ?? ""}</Field>
              <Field label="Site">{open.siteKey ?? "-"}</Field>
              <Field label="IP">{open.ip ?? "-"}</Field>
              <Field label="Request">{open.requestId?.slice(0, 8) ?? "-"}</Field>
            </div>
            {open.before != null && <Field label="Before"><pre className="a-card overflow-x-auto p-2.5 text-[12px]" style={{ boxShadow: "none" }}>{JSON.stringify(open.before, null, 2)}</pre></Field>}
            {open.after != null && <Field label="After"><pre className="a-card overflow-x-auto p-2.5 text-[12px]" style={{ boxShadow: "none" }}>{JSON.stringify(open.after, null, 2)}</pre></Field>}
          </div>
        )}
      </Drawer>
    </>
  );
}
