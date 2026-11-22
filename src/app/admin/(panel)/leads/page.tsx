"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { LeadBadge, SiteBadge } from "@/components/admin/badges";
import { api, errMsg, openAdminUrl, useApi } from "@/components/admin/api";
import { useList } from "@/components/admin/useList";
import { DraftsTab } from "@/components/admin/leads/DraftsTab";
import { ImportModal } from "@/components/admin/leads/ImportModal";
import { Badge, DataTable, Drawer, Field, FilterSelect, FormField, Icon, Modal, PageHeader, SearchInput, fmtDateTime, label, useToast, type Column } from "@/components/admin/ui";

const STATUSES = ["new", "contacted", "interested", "follow_up", "converted", "not_interested", "invalid", "duplicate", "incomplete"] as const;
type Tab = "complete" | "incomplete" | "duplicates";
type Counts = { complete: number; incomplete: number; duplicates: number; followUpsDue: number };
const VIEWS_KEY = "admin-lead-views";

type Lead = {
  id: string; siteKey: string; name: string; mobile: string; email: string | null; city: string | null; course: string | null; source: string; status: string; message: string | null;
  assignedTo: string | null; assigneeName: string | null; createdAt: string; utm: Record<string, string>;
  utmSource: string | null; utmMedium: string | null; utmCampaign: string | null; followUpAt: string | null;
};
type Note = { id: string; kind: string; body: string; authorName: string; createdAt: string };
type Detail = Lead & { drafts?: { id: string; formKey: string; lastStep: string | null; fields: Record<string, string> }[]; pageUrl?: string | null; referrer?: string | null; notes: Note[]; duplicates: { id: string; name: string; mobile: string; status: string; createdAt: string }[]; canEdit: boolean };
type Assignee = { id: string; name: string };

export default function LeadsPage() {
  return <Guard feature="leads"><Leads /></Guard>;
}

const digits = (s: string) => s.replace(/\D/g, "");
const waLink = (p: string) => { const d = digits(p); return `https://wa.me/${d.length === 10 ? "91" + d : d}`; };

function Leads() {
  const { can, me, sites } = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("complete");
  const L = useList<Lead>("leads", { sort: "createdAt", extra: { tab: tab === "duplicates" ? "duplicates" : "complete" } });
  const counts = useApi<Counts>("leads/counts", { site: L.query.site });
  const [importing, setImporting] = useState(false);
  const [views, setViews] = useState<{ name: string; filters: Record<string, string>; q: string }[]>(() => { try { return JSON.parse(localStorage.getItem(VIEWS_KEY) || "[]"); } catch { return []; } });
  const saveViews = (v: typeof views) => { setViews(v); try { localStorage.setItem(VIEWS_KEY, JSON.stringify(v)); } catch { /* storage blocked */ } };
  const assignees = useApi<Assignee[]>("leads/assignees", { site: L.query.site });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const canEdit = can("leads", "edit");
  const facets = (L.meta?.facets ?? {}) as { sources?: string[]; courses?: string[]; cities?: string[]; utmSources?: string[]; utmMediums?: string[]; utmCampaigns?: string[] };
  const reloadAll = () => { L.reload(); counts.reload(); };
  const selIds = Array.from(sel);
  useEffect(() => { setSel(new Set()); }, [L.page, L.query.site]);

  const bulk = async (body: Record<string, unknown>, msg: string) => {
    try { await api("leads/bulk", { body: { ids: selIds, ...body } }); toast(msg); setSel(new Set()); reloadAll(); } catch (e) { toast(errMsg(e)); }
  };

  const quick = async (id: string, body: Record<string, unknown>, msg: string) => {
    try { await api(`leads/${id}`, { method: "PATCH", body }); toast(msg); reloadAll(); } catch (e) { toast(errMsg(e)); }
  };

  const cols: Column<Lead>[] = [
    { key: "name", header: "Lead", primary: true, sortKey: "name", render: (l) => (<div><p className="font-semibold">{l.name}</p><p className="a-muted text-[12px]">{l.mobile}{l.email ? ` - ${l.email}` : ""}</p></div>) },
    { key: "site", header: "Site", render: (l) => <SiteBadge site={l.siteKey} /> },
    { key: "course", header: "Course", sortKey: "course", render: (l) => l.course ?? "-" },
    { key: "city", header: "City", sortKey: "city", render: (l) => l.city ?? "-" },
    { key: "source", header: "Source / UTM", sortKey: "source", render: (l) => (<div><p>{l.source}</p>{(l.utmSource || l.utmCampaign) && <p className="a-muted text-[12px]">{[l.utmSource, l.utmMedium, l.utmCampaign].filter(Boolean).join(" / ")}</p>}</div>) },
    { key: "status", header: "Status", sortKey: "status", render: (l) => (
      <span onClick={(e) => e.stopPropagation()}>
        <select className="a-select" style={{ width: "auto", minWidth: 120 }} aria-label={`Status of ${l.name}`} disabled={!canEdit} value={l.status} onChange={(e) => void quick(l.id, { status: e.target.value }, "Status updated")}>
          {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select></span>) },
    { key: "assignee", header: "Assigned", hideOnCard: true, render: (l) => (
      <span onClick={(e) => e.stopPropagation()}>
        <select className="a-select" style={{ width: "auto", minWidth: 110 }} aria-label={`Assign ${l.name}`} disabled={!canEdit} value={l.assignedTo ?? ""} onChange={(e) => void quick(l.id, { assignedTo: e.target.value || null }, e.target.value ? "Lead assigned" : "Lead unassigned")}>
          <option value="">Unassigned</option>{(assignees.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select></span>) },
    { key: "followUpAt", header: "Follow-up", sortKey: "followUpAt", render: (l) => (l.followUpAt ? <span style={{ color: new Date(l.followUpAt) <= new Date() && !["converted", "not_interested", "invalid"].includes(l.status) ? "var(--a-bad)" : undefined }}>{fmtDateTime(l.followUpAt)}</span> : "-") },
    { key: "contact", header: "Contact", render: (l) => (
      <span className="flex gap-1" onClick={(e) => e.stopPropagation()}>
        <a className="a-btn a-btn-sm" href={`tel:${digits(l.mobile)}`}>Call</a>
        <a className="a-btn a-btn-sm" href={waLink(l.mobile)} target="_blank" rel="noreferrer">WhatsApp</a>
      </span>) },
    { key: "createdAt", header: "Created", sortKey: "createdAt", render: (l) => fmtDateTime(l.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Leads & Enquiries" subtitle={counts.data?.followUpsDue ? `${counts.data.followUpsDue} follow-ups due now` : "Every enquiry, complete or not"}
        actions={<>
          {can("leads", "export") && <button type="button" className="a-btn" onClick={() => { openAdminUrl("leads/export", { ...L.query, page: undefined, pageSize: undefined }, true); toast("Preparing CSV export of the current filters..."); }}><Icon name="download" size={16} />Export CSV</button>}
          {can("leads", "create") && <button type="button" className="a-btn" onClick={() => setImporting(true)}><Icon name="upload" size={16} />Import CSV</button>}
          {can("leads", "create") && <button type="button" className="a-btn a-btn-primary" onClick={() => setAdding(true)}><Icon name="plus" size={16} />Add lead</button>}
        </>} />

      <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Lead lists">
        {([["complete", "Complete leads", counts.data?.complete], ["incomplete", "Incomplete (drafts)", counts.data?.incomplete], ["duplicates", "Duplicates", counts.data?.duplicates]] as const).map(([k, t, n]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`a-btn${tab === k ? " a-btn-primary" : ""}`} onClick={() => { setTab(k); setSel(new Set()); }}>{t} <Badge>{n ?? "-"}</Badge></button>
        ))}
        {tab !== "incomplete" && counts.data?.followUpsDue ? <button type="button" className={`a-btn ml-auto${L.filters.followUp === "due" ? " a-btn-primary" : ""}`} onClick={() => L.setFilter("followUp", L.filters.followUp === "due" ? "" : "due")}>Follow-ups due ({counts.data.followUpsDue})</button> : null}
      </div>
      {tab === "incomplete" ? <DraftsTab onChanged={reloadAll} /> : <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search name, phone, e-mail, city" />
        {sites.length > 1 && <FilterSelect label="Site" all="All sites" value={L.filters.site ?? ""} onChange={(v) => L.setFilter("site", v)} options={me.sites.map((s) => ({ value: s.key, label: s.name }))} />}
        <FilterSelect label="Status" all="All statuses" value={L.filters.status ?? ""} onChange={(v) => L.setFilter("status", v)} options={STATUSES.map((s) => ({ value: s, label: label(s) }))} />
        <FilterSelect label="Course" all="All courses" value={L.filters.course ?? ""} onChange={(v) => L.setFilter("course", v)} options={facets.courses ?? []} />
        <FilterSelect label="Source" all="All sources" value={L.filters.source ?? ""} onChange={(v) => L.setFilter("source", v)} options={facets.sources ?? []} />
        <FilterSelect label="City" all="All cities" value={L.filters.city ?? ""} onChange={(v) => L.setFilter("city", v)} options={facets.cities ?? []} />
        <FilterSelect label="UTM source" all="Any UTM source" value={L.filters.utmSource ?? ""} onChange={(v) => L.setFilter("utmSource", v)} options={facets.utmSources ?? []} />
        <FilterSelect label="UTM medium" all="Any medium" value={L.filters.utmMedium ?? ""} onChange={(v) => L.setFilter("utmMedium", v)} options={facets.utmMediums ?? []} />
        <FilterSelect label="Campaign" all="Any campaign" value={L.filters.utmCampaign ?? ""} onChange={(v) => L.setFilter("utmCampaign", v)} options={facets.utmCampaigns ?? []} />
        <FilterSelect label="Assigned" all="Anyone" value={L.filters.assignedTo ?? ""} onChange={(v) => L.setFilter("assignedTo", v)} options={[{ value: "me", label: "Assigned to me" }, { value: "unassigned", label: "Unassigned" }]} />
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">From</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.from ?? ""} onChange={(e) => L.setFilter("from", e.target.value)} aria-label="Created from" /></label>
        <label className="flex items-center gap-1.5 text-[12.5px]"><span className="a-muted">To</span><input type="date" className="a-input" style={{ width: "auto" }} value={L.filters.to ?? ""} onChange={(e) => L.setFilter("to", e.target.value)} aria-label="Created to" /></label>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="a-muted">Saved views:</span>
        {views.map((v) => (
          <span key={v.name} className="flex items-center gap-1">
            <button type="button" className="a-btn a-btn-sm" onClick={() => { Object.entries(v.filters).forEach(([k, val]) => L.setFilter(k, val)); L.setQ(v.q); }}>{v.name}</button>
            <button type="button" className="a-btn a-btn-sm a-btn-ghost" aria-label={`Remove view ${v.name}`} onClick={() => saveViews(views.filter((x) => x.name !== v.name))}>x</button>
          </span>))}
        <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => { const name = window.prompt("Name this view (current filters and search)"); if (name?.trim()) saveViews([...views.filter((x) => x.name !== name.trim()), { name: name.trim(), filters: { ...L.filters }, q: L.q }]); }}>Save current filters</button>
        <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => { for (const k of Object.keys(L.filters)) L.setFilter(k, ""); L.setQ(""); }}>Clear filters</button>
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}

      {sel.size > 0 && (
        <div className="a-card mb-3 flex flex-wrap items-center gap-2 p-2.5" role="region" aria-label="Bulk actions">
          <b>{sel.size} selected</b>
          <select className="a-select" style={{ width: "auto" }} aria-label="Bulk assign" disabled={!canEdit} defaultValue="" onChange={(e) => { const v = e.target.value; e.target.value = ""; if (v) void bulk({ assignedTo: v === "-" ? null : v }, `Assigned ${sel.size} leads`); }}>
            <option value="">Assign to...</option><option value="-">Unassign</option>{(assignees.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select className="a-select" style={{ width: "auto" }} aria-label="Bulk status" disabled={!canEdit} defaultValue="" onChange={(e) => { const v = e.target.value; e.target.value = ""; if (v) void bulk({ status: v }, `Marked ${sel.size} leads ${label(v)}`); }}>
            <option value="">Set status...</option>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
          {can("leads", "delete") && <button type="button" className="a-btn a-btn-sm a-btn-danger" onClick={() => { if (window.confirm(`Delete ${sel.size} leads? They are hidden from every list.`)) void bulk({ delete: true }, `Deleted ${sel.size} leads`); }}>Delete</button>}
          <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setSel(new Set())}>Clear</button>
        </div>
      )}

      <DataTable caption="Leads" rows={L.rows} columns={cols} getId={(l) => l.id} selectable selected={sel} onSelectedChange={setSel} onRowClick={(l) => setOpenId(l.id)} server={L.server} />
      </>}

      <LeadDrawer id={openId} onClose={() => setOpenId(null)} assignees={assignees.data ?? []} onChanged={reloadAll} />
      <AddLead open={adding} onClose={() => setAdding(false)} onDone={() => { setAdding(false); reloadAll(); }} />
      <ImportModal open={importing} onClose={() => setImporting(false)} onDone={() => { setImporting(false); reloadAll(); }} />
    </>
  );
}

function LeadDrawer({ id, onClose, assignees, onChanged }: { id: string | null; onClose: () => void; assignees: Assignee[]; onChanged: () => void }) {
  const { can } = useAdmin();
  const toast = useToast();
  const d = useApi<Detail>(id ? `leads/${id}` : null);
  const [note, setNote] = useState("");
  const open = d.data && d.data.id === id ? d.data : null;
  const canEdit = !!open?.canEdit && can("leads", "edit");

  const patch = async (body: Record<string, unknown>, msg: string) => {
    if (!open) return;
    try { await api(`leads/${open.id}`, { method: "PATCH", body }); toast(msg); void d.reload(); onChanged(); } catch (e) { toast(errMsg(e)); }
  };
  const logContact = async (channel: "call" | "whatsapp") => {
    if (!open || !can("leads", "create")) return;
    try { await api(`leads/${open.id}/notes`, { body: { body: channel === "call" ? "Called the lead" : "Opened WhatsApp chat", kind: "call", channel } }); void d.reload(); } catch { /* logging is best effort */ }
  };
  const addNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!open || !note.trim()) return;
    try { await api(`leads/${open.id}/notes`, { body: { body: note.trim() } }); setNote(""); toast("Note added"); void d.reload(); } catch (x) { toast(errMsg(x)); }
  };
  const merge = async (dupId: string) => {
    if (!open || !window.confirm("Merge this duplicate into the current lead? The duplicate is hidden and its notes move here.")) return;
    try { await api(`leads/${open.id}/merge`, { body: { mergeIds: [dupId] } }); toast("Duplicate merged"); void d.reload(); onChanged(); } catch (x) { toast(errMsg(x)); }
  };
  const remove = async () => {
    if (!open || !window.confirm(`Delete lead "${open.name}"?`)) return;
    try { await api(`leads/${open.id}`, { method: "DELETE" }); toast("Lead deleted"); onClose(); onChanged(); } catch (x) { toast(errMsg(x)); }
  };

  return (
    <Drawer open={!!id} onClose={onClose} title={open?.name ?? "Lead"} subtitle={open && `${open.id.slice(0, 8)} - ${open.siteKey}`}
      footer={open && can("leads", "delete") && <button type="button" className="a-btn a-btn-danger" onClick={() => void remove()}>Delete lead</button>}>
      {d.loading && !open && <p className="a-muted">Loading...</p>}
      {d.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{d.error}</p>}
      {open && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone"><a href={`tel:${open.mobile}`} onClick={() => void logContact("call")} style={{ color: "var(--a-accent)" }}>{open.mobile}</a></Field>
            <Field label="E-mail">{open.email ?? "-"}</Field>
            <Field label="City">{open.city ?? "-"}</Field>
            <Field label="Course">{open.course ?? "-"}</Field>
            <Field label="Source">{open.source}</Field>
            <Field label="Created">{fmtDateTime(open.createdAt)}</Field>
            <Field label="UTM source / medium">{[open.utmSource, open.utmMedium].filter(Boolean).join(" / ") || "-"}</Field>
            <Field label="Campaign">{open.utmCampaign ?? "-"}</Field>
            <Field label="First touch">{[open.utm?.ft_source, open.utm?.ft_medium, open.utm?.ft_campaign].filter(Boolean).join(" / ") || "-"}</Field>
            <Field label="Landing page"><span className="break-all">{open.utm?.landing_page ?? open.pageUrl ?? "-"}</span></Field>
            <Field label="Referrer"><span className="break-all">{open.referrer ?? open.utm?.referrer ?? "-"}</span></Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <a className="a-btn" href={`tel:${digits(open.mobile)}`} onClick={() => void logContact("call")}>Call</a>
            <a className="a-btn" href={waLink(open.mobile)} target="_blank" rel="noreferrer" onClick={() => void logContact("whatsapp")}>WhatsApp</a>
          </div>
          {open.message && <Field label="Message"><p className="a-card p-2.5" style={{ boxShadow: "none" }}>{open.message}</p></Field>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ls" className="a-label">Status</label>
              <select id="ls" className="a-select mt-1" disabled={!canEdit} value={open.status} onChange={(e) => void patch({ status: e.target.value }, "Status updated")}>
                {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="la" className="a-label">Assigned to</label>
              <select id="la" className="a-select mt-1" disabled={!canEdit} value={open.assignedTo ?? ""} onChange={(e) => void patch({ assignedTo: e.target.value || null }, e.target.value ? "Lead assigned" : "Lead unassigned")}>
                <option value="">Unassigned</option>
                {assignees.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="lf" className="a-label">Follow-up reminder</label>
            <div className="mt-1 flex gap-2">
              <input id="lf" type="datetime-local" className="a-input" disabled={!canEdit} defaultValue={open.followUpAt ? new Date(new Date(open.followUpAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""}
                onChange={(e) => { const v = e.target.value; if (v) void patch({ followUpAt: new Date(v).toISOString() }, "Follow-up set"); }} />
              {open.followUpAt && canEdit && <button type="button" className="a-btn" onClick={() => void patch({ followUpAt: null }, "Follow-up cleared")}>Clear</button>}
            </div>
          </div>
          {open.drafts && open.drafts.length > 0 && (
            <div>
              <h3 className="a-h2 mb-2">Partial entries before submit</h3>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">{open.drafts.map((d) => <li key={d.id} className="rounded-lg p-2 text-[12.5px]" style={{ background: "var(--a-surface2)" }}><b>{d.formKey}</b>, stopped at {d.lastStep ?? "-"}: {Object.entries(d.fields).map(([k, v]) => `${k}=${v}`).join(", ")}</li>)}</ul>
            </div>
          )}
          {open.duplicates.length > 0 && (
            <div>
              <h3 className="a-h2 mb-2">Possible duplicates ({open.duplicates.length})</h3>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {open.duplicates.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
                    <span className="min-w-0 flex-1"><b>{x.name}</b> <span className="a-muted text-[12px]">{x.mobile} - {fmtDateTime(x.createdAt)}</span></span>
                    <Badge>{label(x.status)}</Badge>
                    {canEdit && <button type="button" className="a-btn a-btn-sm" onClick={() => void merge(x.id)}>Merge into this</button>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <h3 className="a-h2 mb-2">Activity & notes</h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {open.notes.length === 0 && <li className="a-muted">No activity yet.</li>}
              {open.notes.map((n) => (
                <li key={n.id} className="rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
                  <p>{n.kind !== "note" && <Badge tone={n.kind === "call" ? "info" : "neutral"}>{label(n.kind)}</Badge>} {n.body}</p>
                  <p className="a-muted mt-1 text-[12px]">{n.authorName} - {fmtDateTime(n.createdAt)}</p>
                </li>
              ))}
            </ul>
            {can("leads", "create") && (
              <form className="mt-3 flex flex-col gap-2" onSubmit={addNote}>
                <label htmlFor="ln" className="a-sr">Add note</label>
                <textarea id="ln" className="a-textarea" placeholder="Add a note..." value={note} onChange={(e) => setNote(e.target.value)} />
                <button type="submit" className="a-btn a-btn-primary self-end">Add note</button>
              </form>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}

function AddLead({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const { sites, site, me } = useAdmin();
  const toast = useToast();
  const [f, setF] = useState({ siteKey: "", name: "", mobile: "", email: "", city: "", course: "", message: "" });
  const [err, setErr] = useState("");
  const writable = me.sites.filter((s) => sites.includes(s.key));
  const key = f.siteKey || (site !== "all" ? site : writable[0]?.key ?? "");
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr("");
    try {
      const r = await api<{ status: string }>("leads", { body: { siteKey: key, name: f.name, mobile: f.mobile, email: f.email || null, city: f.city || null, course: f.course || null, message: f.message || null } });
      toast(r.data.status === "duplicate" ? "Saved as a duplicate of an existing lead" : "Lead added");
      setF({ siteKey: "", name: "", mobile: "", email: "", city: "", course: "", message: "" });
      onDone();
    } catch (x) { setErr(errMsg(x)); }
  };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Modal open={open} onClose={onClose} title="Add lead" subtitle="Phone enquiry, walk-in or referral"
      footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="submit" form="add-lead" className="a-btn a-btn-primary">Save lead</button></>}>
      <form id="add-lead" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <FormField label="Site">{(id) => <select id={id} className="a-select" value={key} onChange={set("siteKey")}>{writable.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select>}</FormField>
        <FormField label="Name">{(id) => <input id={id} className="a-input" value={f.name} onChange={set("name")} required minLength={2} />}</FormField>
        <FormField label="Mobile">{(id) => <input id={id} className="a-input" inputMode="tel" value={f.mobile} onChange={set("mobile")} required />}</FormField>
        <FormField label="E-mail">{(id) => <input id={id} className="a-input" type="email" value={f.email} onChange={set("email")} />}</FormField>
        <FormField label="City">{(id) => <input id={id} className="a-input" value={f.city} onChange={set("city")} />}</FormField>
        <FormField label="Course">{(id) => <input id={id} className="a-input" value={f.course} onChange={set("course")} />}</FormField>
        <div className="sm:col-span-2"><FormField label="Message" error={err}>{(id) => <textarea id={id} className="a-textarea" value={f.message} onChange={set("message")} />}</FormField></div>
      </form>
    </Modal>
  );
}
