"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/** Config-driven list + drawer form for one catalog entity (search, filters, sort, paging, bulk, CSV, confirm-delete, toasts). */
import { useState, type ReactNode } from "react";
import { useAdmin } from "../AdminProvider";
import { api, errMsg } from "../api";
import { useList } from "../useList";
import { DataTable, type Column } from "./DataTable";
import { Drawer } from "./Overlay";
import { BulkBar, CsvTools, type Opt } from "./Kit";
import { Icon } from "./Icon";
import { FilterSelect, FormField, PageHeader, SearchInput } from "./primitives";
import { useToast } from "./Toast";

export type FieldDef = {
  name: string; /** API body key when different from `name`. */ bodyKey?: string; label: string; wide?: boolean; hint?: string; req?: boolean; placeholder?: string;
  type?: "text" | "number" | "textarea" | "select" | "checkbox" | "lines" | "tags" | "url";
  options?: Opt[]; showIf?: (row: any) => boolean;
  /** Replace the default input (receives the current row + setter). */
  custom?: (row: any, set: (p: Record<string, unknown>) => void, canEdit: boolean) => ReactNode;
  /** Convert the row value into the API body value (default handles the standard types). */
  toBody?: (row: any) => unknown;
};
export type FilterDef = { key: string; label: string; all: string; options: Opt[] };
export type CrudCfg = {
  title?: string; subtitle?: string; noun: string; path: string; sort: string; dir?: "asc" | "desc"; search: string; sortKeys?: boolean;
  columns: Column<any>[]; fields: FieldDef[]; blank: () => any; filters?: FilterDef[];
  bulk?: { label: string; patch: Record<string, unknown> }[];
  /** `false` hides the CSV buttons. */
  csv?: boolean; feature?: "colleges" | "content";
  hideHeader?: boolean; extraActions?: ReactNode; drawerExtra?: (row: any, set: (p: Record<string, unknown>) => void) => ReactNode;
  /** Load the full row (with relations) before opening. Default true. */
  loadOnOpen?: boolean; confirmDelete?: string; extraQuery?: Record<string, string>;
};

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const tags = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function bodyOf(fields: FieldDef[], row: any): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const k = f.bodyKey ?? f.name;
    if (f.toBody) { out[k] = f.toBody(row); continue; }
    if (f.custom) continue;
    const v = row[f.name];
    switch (f.type) {
      case "checkbox": out[k] = !!v; break;
      case "number": out[k] = v === "" || v === null || v === undefined ? (f.req ? 0 : null) : Number(v); break;
      case "lines": case "tags": out[k] = Array.isArray(v) ? v : []; break;
      default: { const s = typeof v === "string" ? v.trim() : v; out[k] = s === "" || s === undefined ? (f.req ? "" : null) : s; }
    }
  }
  return out;
}

export function CrudScreen({ cfg }: { cfg: CrudCfg }) {
  const { can } = useAdmin();
  const toast = useToast();
  const feature = cfg.feature ?? "colleges";
  const L = useList<any>(cfg.path, { sort: cfg.sort, dir: cfg.dir ?? "asc", extra: cfg.extraQuery });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<any | null>(null);
  const [err, setErr] = useState("");
  const canEdit = can(feature, "edit"), canCreate = can(feature, "create"), canDelete = can(feature, "delete");

  const open = async (r: any) => {
    if (cfg.loadOnOpen === false) { setEdit(r); setErr(""); return; }
    try { setEdit((await api<any>(`${cfg.path}/${r.id}`)).data); setErr(""); } catch (e) { toast(errMsg(e)); }
  };
  const save = async () => {
    setErr("");
    for (const f of cfg.fields) if (f.req && !f.custom && (edit[f.name] === undefined || edit[f.name] === null || String(edit[f.name]).trim() === "")) { setErr(`${f.label} is required`); return; }
    try {
      const body = bodyOf(cfg.fields, edit);
      if (edit.id) await api(`${cfg.path}/${edit.id}`, { method: "PATCH", body }); else await api(cfg.path, { body });
      toast(edit.id ? `${cfg.noun} saved` : `${cfg.noun} added`);
      setEdit(null); L.reload();
    } catch (e) { setErr(errMsg(e)); }
  };
  const del = async (ids: string[]) => {
    if (!window.confirm(cfg.confirmDelete ?? `Delete ${ids.length} ${cfg.noun}(s)? This removes ${ids.length === 1 ? "it" : "them"} from the website.`)) return;
    try { await api(`${cfg.path}/bulk`, { body: { ids, action: "delete" } }); toast("Deleted"); setSel(new Set()); setEdit(null); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const bulk = async (patch: Record<string, unknown>, label: string) => {
    try { await api(`${cfg.path}/bulk`, { body: { ids: Array.from(sel), action: "update", patch } }); toast(`${label}: ${sel.size}`); setSel(new Set()); L.reload(); } catch (e) { toast(errMsg(e)); }
  };

  const set = (p: Record<string, unknown>) => setEdit((e: any) => ({ ...e, ...p }));
  const field = (f: FieldDef) => {
    if (f.showIf && !f.showIf(edit)) return null;
    const dis = !(edit.id ? canEdit : canCreate);
    const v = edit[f.name];
    let input: (id: string) => ReactNode;
    if (f.custom) input = () => f.custom!(edit, set, !dis);
    else if (f.type === "checkbox") return <label key={f.name} className="flex items-center gap-2 text-[13.5px] sm:col-span-2"><input type="checkbox" className="a-check" disabled={dis} checked={!!v} onChange={(e) => set({ [f.name]: e.target.checked })} />{f.label}</label>;
    else if (f.type === "textarea") input = (id) => <textarea id={id} className="a-textarea" rows={4} disabled={dis} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value })} />;
    else if (f.type === "lines") input = (id) => <textarea id={id} className="a-textarea" rows={4} disabled={dis} placeholder={f.placeholder ?? "One per line"} value={(v ?? []).join("\n")} onChange={(e) => set({ [f.name]: lines(e.target.value) })} />;
    else if (f.type === "tags") input = (id) => <input id={id} className="a-input" disabled={dis} placeholder="comma, separated" value={(v ?? []).join(", ")} onChange={(e) => set({ [f.name]: tags(e.target.value) })} />;
    else if (f.type === "select") input = (id) => (
      <select id={id} className="a-select" disabled={dis} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value })}>
        {!f.req && <option value="">-</option>}{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
    else input = (id) => <input id={id} className="a-input" disabled={dis} type={f.type === "number" ? "number" : f.type === "url" ? "url" : "text"} placeholder={f.placeholder} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value })} />;
    return <div key={f.name} className={f.wide ? "sm:col-span-2" : ""}><FormField label={f.label + (f.req ? " *" : "")} hint={f.hint}>{input}</FormField></div>;
  };

  const query: Record<string, string | undefined> = { q: L.q || undefined, site: undefined, sort: L.sort.key, order: L.sort.dir, ...L.filters };
  return (
    <>
      {!cfg.hideHeader && (
        <PageHeader title={cfg.title ?? cfg.noun} subtitle={cfg.subtitle ? `${cfg.subtitle}${L.meta ? ` - ${L.meta.total} total` : ""}` : L.meta ? `${L.meta.total} total` : undefined} actions={<>
          {cfg.extraActions}
          {cfg.csv !== false && <CsvTools base={cfg.path} query={query} noun={cfg.noun} canImport={canCreate} canExport={can(feature, "export")} onDone={L.reload} />}
          {canCreate && <button type="button" className="a-btn a-btn-primary" onClick={() => { setEdit(cfg.blank()); setErr(""); }}><Icon name="plus" size={16} />Add {cfg.noun}</button>}
        </>} />
      )}
      {cfg.hideHeader && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="a-muted">{cfg.subtitle}{L.meta ? ` - ${L.meta.total} total` : ""}</p>
          <div className="flex flex-wrap gap-2">
            {cfg.extraActions}
            {cfg.csv !== false && <CsvTools base={cfg.path} query={query} noun={cfg.noun} canImport={canCreate} canExport={can(feature, "export")} onDone={L.reload} />}
            {canCreate && <button type="button" className="a-btn a-btn-primary" onClick={() => { setEdit(cfg.blank()); setErr(""); }}><Icon name="plus" size={16} />Add {cfg.noun}</button>}
          </div>
        </div>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder={cfg.search} />
        {cfg.filters?.map((f) => <FilterSelect key={f.key} label={f.label} all={f.all} value={L.filters[f.key] ?? ""} onChange={(v) => L.setFilter(f.key, v)} options={f.options} />)}
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <BulkBar count={sel.size} onClear={() => setSel(new Set())}>
        {canEdit && cfg.bulk?.map((b) => <button key={b.label} type="button" className="a-btn a-btn-sm" onClick={() => void bulk(b.patch, b.label)}>{b.label}</button>)}
        {canDelete && <button type="button" className="a-btn a-btn-sm a-btn-danger" onClick={() => void del(Array.from(sel))}>Delete</button>}
      </BulkBar>
      <DataTable caption={cfg.noun} rows={L.rows} columns={cfg.columns} getId={(r: any) => r.id} selectable={canEdit} selected={sel} onSelectedChange={setSel} onRowClick={(r) => void open(r)} server={L.server} />
      {edit && (
        <Drawer open onClose={() => setEdit(null)} title={edit.id ? String(edit.name ?? edit.title ?? edit.pincode ?? cfg.noun) : `Add ${cfg.noun}`}
          footer={<>
            {edit.id && canDelete && <button type="button" className="a-btn a-btn-danger mr-auto" onClick={() => void del([edit.id])}>Delete</button>}
            <button type="button" className="a-btn" onClick={() => setEdit(null)}>Cancel</button>
            {(edit.id ? canEdit : canCreate) && <button type="button" className="a-btn a-btn-primary" onClick={() => void save()}>Save</button>}
          </>}>
          {err && <p role="alert" className="mb-3" style={{ color: "var(--a-bad)" }}>{err}</p>}
          <div className="grid gap-3 sm:grid-cols-2">{cfg.fields.map(field)}</div>
          {cfg.drawerExtra?.(edit, set)}
        </Drawer>
      )}
    </>
  );
}

export const yesNo = (b: boolean | undefined | null) => (b ? "Yes" : "No");
export const toOpts = (a: readonly string[]): Opt[] => a.map((v) => ({ value: v, label: v }));
