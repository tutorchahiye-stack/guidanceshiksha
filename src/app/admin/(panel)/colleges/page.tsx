"use client";
import { useState, type ChangeEvent } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { api, errMsg } from "@/components/admin/api";
import { useList } from "@/components/admin/useList";
import { Badge, DataTable, Drawer, FilterSelect, FormField, Icon, Modal, PageHeader, SearchInput, useToast, type Column } from "@/components/admin/ui";

type Programme = { name: string; dept: string; level: string; duration?: string | null; intake?: string | null };
type College = {
  id: string; slug: string; name: string; shortName: string | null; category: "ipu" | "ncr-private" | "deemed"; ownership: string | null; city: string | null; state: string | null; address: string | null;
  established: string | null; affiliation: string | null; approvals: string[]; website: string | null; approxFeeText: string | null; about: string | null; highlights: string[];
  contactPhone: string | null; contactEmail: string | null; verified: boolean; featured: boolean; hidden: boolean; sortOrder: number; programmes?: Programme[];
};
const CAT_LABEL = { ipu: "IPU affiliated", "ncr-private": "NCR private", deemed: "Deemed" } as const;

export default function CollegesPage() {
  return <Guard feature="colleges"><Colleges /></Guard>;
}

const blank = (): College => ({ id: "", slug: "", name: "", shortName: "", category: "ncr-private", ownership: "Private", city: "", state: "", address: "", established: "", affiliation: "", approvals: [], website: "", approxFeeText: "", about: "", highlights: [], contactPhone: "", contactEmail: "", verified: false, featured: false, hidden: false, sortOrder: 0, programmes: [] });

function Colleges() {
  const { can } = useAdmin();
  const toast = useToast();
  const L = useList<College>("directory/colleges", { sort: "name", dir: "asc" });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<College | null>(null);
  const [importing, setImporting] = useState(false);
  const canEdit = can("colleges", "edit");

  const open = async (c: College) => {
    try { setEdit((await api<College>(`directory/colleges/${c.id}`)).data); } catch (e) { toast(errMsg(e)); }
  };
  const toggle = async (c: College, field: "featured" | "hidden") => {
    try { await api(`directory/colleges/${c.id}`, { method: "PATCH", body: { [field]: !c[field] } }); toast(field === "featured" ? (c.featured ? "Removed from featured" : "Featured on home") : (c.hidden ? "Visible on the site" : "Hidden from the site")); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const bulk = async (patch: Record<string, boolean>, msg: string) => {
    try { await api("directory/colleges/bulk", { body: { ids: Array.from(sel), action: "update", patch } }); toast(msg); setSel(new Set()); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const del = async (ids: string[]) => {
    if (!window.confirm(`Delete ${ids.length} college(s)? They disappear from the website.`)) return;
    try { await api("directory/colleges/bulk", { body: { ids, action: "delete" } }); toast("Deleted"); setSel(new Set()); setEdit(null); L.reload(); } catch (e) { toast(errMsg(e)); }
  };

  const cols: Column<College>[] = [
    { key: "name", header: "College", primary: true, sortKey: "name", render: (c) => (<div><p className="font-semibold">{c.name}{c.verified && <span className="ml-1.5"><Badge tone="ok">Verified</Badge></span>}</p><p className="a-muted text-[12px]">{c.shortName ?? c.slug} {c.affiliation ? `- ${c.affiliation}` : ""}</p></div>) },
    { key: "category", header: "Type", sortKey: "category", render: (c) => <Badge tone={c.category === "ipu" ? "accent" : "info"}>{CAT_LABEL[c.category]}</Badge> },
    { key: "city", header: "City", sortKey: "city", render: (c) => c.city ?? "-" },
    { key: "fee", header: "Fee", render: (c) => c.approxFeeText ?? "-" },
    { key: "featured", header: "Featured", render: (c) => <input type="checkbox" role="switch" className="a-switch" checked={c.featured} disabled={!canEdit} aria-label={`Featured: ${c.name}`} onClick={(e) => e.stopPropagation()} onChange={() => void toggle(c, "featured")} /> },
    { key: "hidden", header: "Visible", render: (c) => <input type="checkbox" role="switch" className="a-switch" checked={!c.hidden} disabled={!canEdit} aria-label={`Visible: ${c.name}`} onClick={(e) => e.stopPropagation()} onChange={() => void toggle(c, "hidden")} /> },
  ];

  return (
    <>
      <PageHeader title="Colleges" subtitle={`Shared by all sites${L.meta ? ` - ${L.meta.total} colleges` : ""}`}
        actions={<>
          {can("colleges", "create") && <button type="button" className="a-btn" onClick={() => setImporting(true)}><Icon name="upload" size={16} />Import CSV / JSON</button>}
          {can("colleges", "create") && <button type="button" className="a-btn a-btn-primary" onClick={() => setEdit(blank())}><Icon name="plus" size={16} />Add college</button>}
        </>} />
      <div className="mb-3 flex flex-wrap gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search college, city, affiliation" />
        <FilterSelect label="Type" all="All types" value={L.filters.category ?? ""} onChange={(v) => L.setFilter("category", v)} options={Object.entries(CAT_LABEL).map(([value, label]) => ({ value, label }))} />
        <FilterSelect label="Featured" all="Featured: any" value={L.filters.featured ?? ""} onChange={(v) => L.setFilter("featured", v)} options={[{ value: "true", label: "Featured only" }, { value: "false", label: "Not featured" }]} />
        <FilterSelect label="Visibility" all="Visibility: any" value={L.filters.hidden ?? ""} onChange={(v) => L.setFilter("hidden", v)} options={[{ value: "true", label: "Hidden only" }, { value: "false", label: "Visible only" }]} />
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      {sel.size > 0 && canEdit && (
        <div className="a-card mb-3 flex flex-wrap items-center gap-2 p-2.5" role="region" aria-label="Bulk actions">
          <b>{sel.size} selected</b>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ featured: true }, "Featured")}>Feature</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ featured: false }, "Unfeatured")}>Unfeature</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ hidden: true }, "Hidden from site")}>Hide</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ hidden: false }, "Shown on site")}>Show</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ verified: true }, "Marked verified")}>Mark verified</button>
          {can("colleges", "delete") && <button type="button" className="a-btn a-btn-sm a-btn-danger" onClick={() => void del(Array.from(sel))}>Delete</button>}
          <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setSel(new Set())}>Clear</button>
        </div>
      )}
      <DataTable caption="Colleges" rows={L.rows} columns={cols} getId={(c) => c.id} selectable={canEdit} selected={sel} onSelectedChange={setSel} onRowClick={(c) => void open(c)} server={L.server} />
      <CollegeEditor edit={edit} setEdit={setEdit} canEdit={edit?.id ? canEdit : can("colleges", "create")} canDelete={can("colleges", "delete")} onSaved={() => { setEdit(null); L.reload(); }} onDelete={(id) => void del([id])} />
      <ImportModal open={importing} onClose={() => setImporting(false)} onDone={() => { setImporting(false); L.reload(); }} />
    </>
  );
}

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function CollegeEditor({ edit, setEdit, canEdit, canDelete, onSaved, onDelete }: { edit: College | null; setEdit: (c: College | null) => void; canEdit: boolean; canDelete: boolean; onSaved: () => void; onDelete: (id: string) => void }) {
  const toast = useToast();
  const [err, setErr] = useState("");
  if (!edit) return <Drawer open={false} onClose={() => undefined} title="" children={null} />;
  const set = (p: Partial<College>) => setEdit({ ...edit, ...p });
  const progs = edit.programmes ?? [];
  const setProg = (i: number, p: Partial<Programme>) => set({ programmes: progs.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const text = (k: keyof College, lab: string, o: { wide?: boolean; type?: string } = {}) => (
    <div className={o.wide ? "sm:col-span-2" : ""}><FormField label={lab}>{(id) => <input id={id} className="a-input" type={o.type ?? "text"} disabled={!canEdit} value={String(edit[k] ?? "")} onChange={(e) => set({ [k]: e.target.value } as Partial<College>)} />}</FormField></div>
  );
  const save = async () => {
    setErr("");
    const body = {
      name: edit.name, shortName: edit.shortName || null, category: edit.category, ownership: edit.ownership || null, city: edit.city || null, state: edit.state || null, address: edit.address || null,
      established: edit.established || null, affiliation: edit.affiliation || null, approvals: edit.approvals, website: edit.website || null, approxFeeText: edit.approxFeeText || null, about: edit.about || null,
      highlights: edit.highlights, contactPhone: edit.contactPhone || null, contactEmail: edit.contactEmail || null, verified: edit.verified, featured: edit.featured, hidden: edit.hidden, sortOrder: Number(edit.sortOrder) || 0,
      programmes: progs.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), dept: p.dept.trim() || "General", level: p.level || "UG", duration: p.duration || null, intake: p.intake || null })),
    };
    try {
      if (edit.id) await api(`directory/colleges/${edit.id}`, { method: "PATCH", body });
      else await api("directory/colleges", { body });
      toast(edit.id ? "College saved" : "College added");
      onSaved();
    } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <Drawer open onClose={() => setEdit(null)} title={edit.id ? edit.name : "Add college"} subtitle={edit.id ? edit.slug : "Shown on every site that lists colleges"}
      footer={<>
        {edit.id && canDelete && <button type="button" className="a-btn a-btn-danger mr-auto" onClick={() => onDelete(edit.id)}>Delete</button>}
        <button type="button" className="a-btn" onClick={() => setEdit(null)}>Cancel</button>
        {canEdit && <button type="button" className="a-btn a-btn-primary" onClick={() => void save()}>Save</button>}
      </>}>
      <div className="grid gap-3 sm:grid-cols-2">
        {text("name", "College name", { wide: true })}
        {text("shortName", "Short name")}
        <FormField label="Type">{(id) => <select id={id} className="a-select" disabled={!canEdit} value={edit.category} onChange={(e) => set({ category: e.target.value as College["category"] })}>{Object.entries(CAT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</FormField>
        {text("ownership", "Ownership")}{text("established", "Established")}
        {text("city", "City")}{text("state", "State")}
        {text("address", "Address", { wide: true })}
        {text("affiliation", "Affiliation / university", { wide: true })}
        {text("website", "Website", { type: "url", wide: true })}
        {text("approxFeeText", "Approx. fee (text)", { wide: true })}
        {text("contactPhone", "Phone")}{text("contactEmail", "E-mail")}
        <div className="sm:col-span-2"><FormField label="About">{(id) => <textarea id={id} className="a-textarea" disabled={!canEdit} value={edit.about ?? ""} onChange={(e) => set({ about: e.target.value })} />}</FormField></div>
        <div className="sm:col-span-2"><FormField label="Highlights (one per line)">{(id) => <textarea id={id} className="a-textarea" disabled={!canEdit} value={edit.highlights.join("\n")} onChange={(e) => set({ highlights: lines(e.target.value) })} />}</FormField></div>
        <div className="sm:col-span-2"><FormField label="Approvals (comma separated)">{(id) => <input id={id} className="a-input" disabled={!canEdit} value={edit.approvals.join(", ")} onChange={(e) => set({ approvals: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />}</FormField></div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 sm:col-span-2">
          {([["verified", "Verified details"], ["featured", "Featured on home"], ["hidden", "Hidden from website"]] as const).map(([k, l]) => (
            <label key={k} className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" disabled={!canEdit} checked={edit[k]} onChange={(e) => set({ [k]: e.target.checked } as Partial<College>)} />{l}</label>
          ))}
        </div>
        <div className="sm:col-span-2">
          <div className="mb-1 flex items-center justify-between"><span className="a-label">Programmes ({progs.length})</span>{canEdit && <button type="button" className="a-btn a-btn-sm" onClick={() => set({ programmes: [...progs, { name: "", dept: "", level: "UG", duration: "" }] })}><Icon name="plus" size={14} />Add</button>}</div>
          <div className="flex flex-col gap-2">
            {progs.map((p, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_70px_90px_auto] gap-1.5 max-sm:grid-cols-2">
                <input className="a-input" aria-label="Programme name" placeholder="Programme" disabled={!canEdit} value={p.name} onChange={(e) => setProg(i, { name: e.target.value })} />
                <input className="a-input" aria-label="Department" placeholder="Department" disabled={!canEdit} value={p.dept} onChange={(e) => setProg(i, { dept: e.target.value })} />
                <select className="a-select" aria-label="Level" disabled={!canEdit} value={p.level} onChange={(e) => setProg(i, { level: e.target.value })}>{["UG", "PG", "Diploma", "PhD"].map((l) => <option key={l}>{l}</option>)}</select>
                <input className="a-input" aria-label="Duration" placeholder="Duration" disabled={!canEdit} value={p.duration ?? ""} onChange={(e) => setProg(i, { duration: e.target.value })} />
                {canEdit && <button type="button" className="a-btn a-btn-sm a-btn-icon a-btn-ghost" aria-label="Remove programme" onClick={() => set({ programmes: progs.filter((_, j) => j !== i) })}><Icon name="close" size={14} /></button>}
              </div>
            ))}
          </div>
        </div>
        {err && <p role="alert" className="sm:col-span-2" style={{ color: "var(--a-bad)" }}>{err}</p>}
      </div>
    </Drawer>
  );
}

function ImportModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [data, setData] = useState("");
  const [mode, setMode] = useState<"skip" | "update">("skip");
  const [result, setResult] = useState<{ created: number; updated: number; skipped: number; errors: { row: number; message: string }[]; dryRun: boolean } | null>(null);
  const [err, setErr] = useState("");
  const file = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setData(await f.text());
    setFormat(f.name.toLowerCase().endsWith(".json") ? "json" : "csv");
    setResult(null);
  };
  const run = async (dryRun: boolean) => {
    setErr("");
    try {
      let payload: unknown = data;
      if (format === "json") payload = JSON.parse(data);
      const r = await api<NonNullable<typeof result>>("directory/colleges/import", { body: { format, data: payload, mode, dryRun } });
      setResult(r.data);
      if (!dryRun) { toast(`Imported: ${r.data.created} new, ${r.data.updated} updated`); onDone(); }
    } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Import colleges" subtitle="CSV columns: name, category (ipu | ncr-private | deemed), city, state, ownership, affiliation, website, approxFeeText, about, highlights (a|b), featured, hidden, programmes (Name:Dept:Level:Duration; ...)"
      footer={<><button type="button" className="a-btn" onClick={onClose}>Close</button><button type="button" className="a-btn" disabled={!data.trim()} onClick={() => void run(true)}>Check only</button><button type="button" className="a-btn a-btn-primary" disabled={!data.trim()} onClick={() => void run(false)}>Import</button></>}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="a-btn"><Icon name="upload" size={16} />Choose file<input type="file" accept=".csv,.json,text/csv,application/json" hidden onChange={(e) => void file(e)} /></label>
          <select className="a-select" style={{ width: "auto" }} aria-label="Format" value={format} onChange={(e) => setFormat(e.target.value as "csv" | "json")}><option value="csv">CSV</option><option value="json">JSON</option></select>
          <select className="a-select" style={{ width: "auto" }} aria-label="Existing colleges" value={mode} onChange={(e) => setMode(e.target.value as "skip" | "update")}><option value="skip">Skip existing</option><option value="update">Update existing</option></select>
        </div>
        <textarea className="a-textarea" style={{ minHeight: 160, fontFamily: "ui-monospace, monospace", fontSize: 12 }} aria-label="Paste CSV or JSON" placeholder="Paste CSV or JSON here" value={data} onChange={(e) => { setData(e.target.value); setResult(null); }} />
        {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
        {result && (
          <div className="a-card p-3" style={{ boxShadow: "none" }}>
            <p><b>{result.dryRun ? "Check result" : "Done"}:</b> {result.created} new, {result.updated} updated, {result.skipped} skipped, {result.errors.length} errors</p>
            {result.errors.slice(0, 8).map((e) => <p key={e.row} className="text-[12.5px]" style={{ color: "var(--a-bad)" }}>Row {e.row}: {e.message}</p>)}
          </div>
        )}
      </div>
    </Modal>
  );
}
