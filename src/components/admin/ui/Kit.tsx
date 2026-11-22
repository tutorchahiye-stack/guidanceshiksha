"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/** Shared admin building blocks: MultiSelect, CsvTools (export / template / import with dry-run + error report), BulkBar. */
import { useMemo, useState, type ReactNode } from "react";
import { api, errMsg, openAdminUrl } from "../api";
import { Icon } from "./Icon";
import { Modal } from "./Overlay";
import { useToast } from "./Toast";

export type Opt = { value: string; label: string; hint?: string };

/** Searchable checkbox list. `value` = selected ids. Works for hundreds of options. */
export function MultiSelect({ options, value, onChange, placeholder = "Search...", disabled, max = 8 }: { options: Opt[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string; disabled?: boolean; max?: number }) {
  const [q, setQ] = useState("");
  const sel = useMemo(() => new Set(value), [value]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return options.filter((o) => !t || o.label.toLowerCase().includes(t) || (o.hint ?? "").toLowerCase().includes(t)).slice(0, 200);
  }, [options, q]);
  const label = (id: string) => options.find((o) => o.value === id)?.label ?? id;
  const toggle = (id: string) => onChange(sel.has(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((id) => (
            <span key={id} className="a-badge" data-tone="accent">
              {label(id)}
              {!disabled && <button type="button" aria-label={`Remove ${label(id)}`} className="ml-1" onClick={() => toggle(id)}>×</button>}
            </span>
          ))}
        </div>
      )}
      {!disabled && (
        <>
          <input className="a-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
          <div className="a-card overflow-y-auto p-1" style={{ maxHeight: `${max * 34}px` }} role="listbox" aria-multiselectable="true">
            {shown.length === 0 && <p className="a-muted p-2 text-[13px]">No matches</p>}
            {shown.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-[13.5px] hover:bg-[var(--a-surface2)]">
                <input type="checkbox" className="a-check" checked={sel.has(o.value)} onChange={() => toggle(o.value)} />
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.hint && <span className="a-muted text-[12px]">{o.hint}</span>}
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

type ImportResult = {
  total: number; created: number; updated: number; skipped: number; dryRun: boolean;
  errors: { row: number; message: string }[]; warnings: { row: number; message: string }[]; preview: { row: number; action: string; label: string }[];
};

/** Export CSV, download a blank template and import CSV with a dry-run preview. `base` = API path without trailing slash, e.g. "colleges" or "geo/cities". */
export function CsvTools({ base, query, canImport, canExport, onDone, noun }: { base: string; query?: Record<string, string | undefined>; canImport: boolean; canExport: boolean; onDone: () => void; noun: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {canExport && <button type="button" className="a-btn" onClick={() => openAdminUrl(`${base}/export`, query, true)}><Icon name="download" size={16} />Export CSV</button>}
      {canImport && <button type="button" className="a-btn" onClick={() => setOpen(true)}><Icon name="upload" size={16} />Import CSV</button>}
      {open && <ImportModal base={base} noun={noun} onClose={() => setOpen(false)} onDone={() => { setOpen(false); onDone(); }} />}
    </>
  );
}

function ImportModal({ base, noun, onClose, onDone }: { base: string; noun: string; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"skip" | "update">("skip");
  const [res, setRes] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async (dryRun: boolean) => {
    setBusy(true); setErr("");
    try {
      const r = (await api<ImportResult>(`${base}/import`, { body: { format: "csv", data: text, mode, dryRun } })).data;
      setRes(r);
      if (!dryRun) { toast(`Imported: ${r.created} added, ${r.updated} updated, ${r.skipped} skipped`); onDone(); }
    } catch (e) { setErr(errMsg(e)); setRes(null); } finally { setBusy(false); }
  };
  const readFile = async (f: File | undefined) => { if (f) { setText(await f.text()); setRes(null); } };
  const clean = !!res && res.dryRun && res.errors.length === 0 && res.created + res.updated > 0;
  return (
    <Modal open onClose={onClose} title={`Import ${noun} from CSV`} subtitle="Step 1: choose a file. Step 2: check it (nothing is saved). Step 3: import."
      footer={<>
        <button type="button" className="a-btn" onClick={onClose}>Close</button>
        <button type="button" className="a-btn" disabled={busy || !text.trim()} onClick={() => void run(true)}>Check file</button>
        <button type="button" className="a-btn a-btn-primary" disabled={busy || !res || !res.dryRun || res.created + res.updated === 0} onClick={() => void run(false)}>
          {clean ? "Import now" : res && res.errors.length ? "Import valid rows only" : "Import"}
        </button>
      </>}>
      <div className="flex flex-col gap-3">
        <p className="a-muted text-[13px]">Use the <button type="button" className="underline" onClick={() => openAdminUrl(`${base}/export`, { template: "1" }, true)}>blank template</button> for the right column names. Lists use | between values. Max 1 MB per file.</p>
        <input type="file" accept=".csv,text/csv" onChange={(e) => void readFile(e.target.files?.[0])} aria-label="CSV file" />
        <textarea className="a-textarea" rows={5} placeholder="...or paste CSV here (first line = column names)" value={text} onChange={(e) => { setText(e.target.value); setRes(null); }} />
        <div className="flex flex-wrap gap-4 text-[13.5px]">
          <label className="flex items-center gap-2"><input type="radio" checked={mode === "skip"} onChange={() => { setMode("skip"); setRes(null); }} />Add new only (skip existing)</label>
          <label className="flex items-center gap-2"><input type="radio" checked={mode === "update"} onChange={() => { setMode("update"); setRes(null); }} />Add new and update existing (blank cells keep old values)</label>
        </div>
        {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
        {res && (
          <div className="a-card p-3 text-[13.5px]">
            <p className="font-semibold">{res.dryRun ? "Check result (nothing saved yet)" : "Import finished"}: {res.total} rows - {res.created} to add, {res.updated} to update, {res.skipped} skipped, {res.errors.length} with errors</p>
            {res.errors.length > 0 && (
              <div className="mt-2"><p className="font-semibold" style={{ color: "var(--a-bad)" }}>Errors (these rows will not be imported)</p>
                <ul className="max-h-40 list-disc overflow-y-auto pl-5">{res.errors.slice(0, 100).map((e, i) => <li key={i}>Row {e.row + 1}: {e.message}</li>)}</ul></div>
            )}
            {res.warnings.length > 0 && (
              <div className="mt-2"><p className="font-semibold" style={{ color: "var(--a-warn)" }}>Warnings</p>
                <ul className="max-h-32 list-disc overflow-y-auto pl-5">{res.warnings.slice(0, 100).map((e, i) => <li key={i}>Row {e.row + 1}: {e.message}</li>)}</ul></div>
            )}
            {res.preview.length > 0 && (
              <div className="mt-2"><p className="font-semibold">Preview</p>
                <ul className="max-h-40 overflow-y-auto">{res.preview.slice(0, 50).map((p) => <li key={p.row}><span className="a-badge" data-tone={p.action === "create" ? "ok" : p.action === "update" ? "info" : "neutral"}>{p.action}</span> {p.label}</li>)}</ul></div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Bar shown when rows are selected. Children = action buttons. */
export function BulkBar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  if (!count) return null;
  return (
    <div className="a-card mb-3 flex flex-wrap items-center gap-2 p-2.5" role="region" aria-label="Bulk actions">
      <b>{count} selected</b>{children}
      <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={onClear}>Clear</button>
    </div>
  );
}
