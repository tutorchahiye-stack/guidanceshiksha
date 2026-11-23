"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { api, errMsg, openAdminUrl, useApi } from "../api";
import { Alert, Badge, Button, ConfirmDialog, DataTable, EmptyState, FormRow, Icon, Modal, Skeleton, useToast, type Column } from "../ui";

type Rule = { from: string; to: string; code: 301 | 302; note?: string; enabled?: boolean };
type Data = { rules: Rule[]; warnings: string[] };

export function RedirectsTab({ site, canEdit, canExport, prefill, onPrefillUsed }: { site: string; canEdit: boolean; canExport: boolean; prefill?: string; onPrefillUsed?: () => void }) {
  const toast = useToast();
  const L = useApi<Data>("seo/redirects", { site });
  const [edit, setEdit] = useState<{ rule: Rule; old?: string } | null>(prefill ? { rule: { from: prefill, to: "/", code: 301 } } : null);
  const [imp, setImp] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [del, setDel] = useState<string[] | null>(null);
  const [q, setQ] = useState("");
  if (prefill && !edit) onPrefillUsed?.();
  const post = async (body: any, msg: string) => {
    try { const r = (await api<Data>("seo/redirects", { query: { site }, body })).data; L.setData(r); toast(msg); return r; } catch (e) { toast(errMsg(e)); return null; }
  };
  const rows = (L.data?.rules ?? []).filter((r) => !q || (r.from + r.to + (r.note ?? "")).toLowerCase().includes(q.toLowerCase()));
  const cols: Column<Rule>[] = [
    { key: "from", header: "Old address", primary: true, sort: (r) => r.from, render: (r) => <code className="text-[12.5px]">{r.from}</code> },
    { key: "to", header: "Goes to", sort: (r) => r.to, render: (r) => <code className="break-all text-[12.5px]">{r.to}</code> },
    { key: "code", header: "Type", sort: (r) => r.code, render: (r) => <Badge tone={r.code === 301 ? "info" : "neutral"}>{r.code === 301 ? "301 permanent" : "302 temporary"}</Badge> },
    { key: "on", header: "Status", render: (r) => <Badge tone={r.enabled === false ? "neutral" : "ok"}>{r.enabled === false ? "Off" : "Active"}</Badge> },
    { key: "note", header: "Note", hideOnCard: true, render: (r) => <span className="a-muted">{r.note}</span> },
  ];
  return (
    <>
      <p className="a-muted mb-3 text-[13px]">Send visitors and Google from an old address to a new one. Use <b>301</b> when a page moved for good. End the old address with <code>*</code> to move a whole section (<code>/old/*</code> to <code>/new/*</code>). Changes work within about a minute.</p>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className="a-input" style={{ maxWidth: 260 }} placeholder="Search redirects" aria-label="Search redirects" value={q} onChange={(e) => setQ(e.target.value)} />
        {canEdit && <Button variant="primary" icon="plus" onClick={() => setEdit({ rule: { from: "", to: "", code: 301 } })}>Add redirect</Button>}
        {canEdit && <button type="button" className="a-btn" onClick={() => setImp(true)}><Icon name="upload" size={16} />Import CSV</button>}
        {canExport && <button type="button" className="a-btn" onClick={() => openAdminUrl("seo/redirects", { site, format: "csv" }, true)}><Icon name="download" size={16} />Export CSV</button>}
        {canEdit && sel.size > 0 && <>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void post({ action: "toggle", froms: Array.from(sel), enabled: false }, "Switched off").then(() => setSel(new Set()))}>Switch off</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void post({ action: "toggle", froms: Array.from(sel), enabled: true }, "Switched on").then(() => setSel(new Set()))}>Switch on</button>
          <button type="button" className="a-btn a-btn-sm a-btn-danger" onClick={() => setDel(Array.from(sel))}>Delete</button>
        </>}
      </div>
      {L.data?.warnings.length ? <div className="mb-3"><Alert tone="warn" title="Check these redirects"><ul className="list-disc pl-5">{L.data.warnings.slice(0, 8).map((w) => <li key={w}>{w}</li>)}</ul></Alert></div> : null}
      {L.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      {L.loading && !L.data ? <Skeleton rows={5} /> : (
        <DataTable caption="Redirects" rows={rows} columns={cols} getId={(r) => r.from} pageSize={25} selectable={canEdit} selected={sel} onSelectedChange={setSel} onRowClick={(r) => setEdit({ rule: r, old: r.from })}
          empty={<EmptyState title="No redirects yet" hint="Add one when you rename or delete a page, so visitors and Google do not hit an error." />} />
      )}
      {edit && <RuleModal init={edit} onClose={() => setEdit(null)} canEdit={canEdit} onSave={async (rule, old) => { const r = await post({ action: "save", rule, oldFrom: old }, "Redirect saved"); if (r) setEdit(null); }} onDelete={(f) => { setEdit(null); setDel([f]); }} />}
      {imp && <ImportModal site={site} onClose={() => setImp(false)} onDone={(r) => { L.setData(r); setImp(false); }} />}
      <ConfirmDialog open={!!del} danger title={`Delete ${del?.length ?? 0} redirect(s)?`} message="Visitors will see the normal page (or a 404) at the old address." confirmLabel="Delete" onCancel={() => setDel(null)} onConfirm={() => { const f = del!; setDel(null); setSel(new Set()); void post({ action: "delete", froms: f }, "Deleted"); }} />
    </>
  );
}

function RuleModal({ init, canEdit, onClose, onSave, onDelete }: { init: { rule: Rule; old?: string }; canEdit: boolean; onClose: () => void; onSave: (r: Rule, old?: string) => Promise<void>; onDelete: (from: string) => void }) {
  const [r, setR] = useState<Rule>(init.rule);
  const [busy, setBusy] = useState(false);
  return (
    <Modal open onClose={onClose} title={init.old ? "Edit redirect" : "Add redirect"}
      footer={<>
        {init.old && canEdit && <button type="button" className="a-btn a-btn-danger mr-auto" onClick={() => onDelete(init.old!)}>Delete</button>}
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        {canEdit && <Button variant="primary" loading={busy} disabled={!r.from.trim() || !r.to.trim()} onClick={async () => { setBusy(true); await onSave(r, init.old); setBusy(false); }}>Save</Button>}
      </>}>
      <div className="flex flex-col gap-3">
        <FormRow label="Old address" help="Starts with /, for example /old-page. End with * to cover everything below it.">{(id) => <input id={id} className="a-input" disabled={!canEdit} value={r.from} placeholder="/old-page" onChange={(e) => setR({ ...r, from: e.target.value })} />}</FormRow>
        <FormRow label="New address" help="A page on this site (/new-page) or a full link (https://...). With a * rule, use /new/* to keep the rest of the path.">{(id) => <input id={id} className="a-input" disabled={!canEdit} value={r.to} placeholder="/new-page" onChange={(e) => setR({ ...r, to: e.target.value })} />}</FormRow>
        <FormRow label="Type">{(id) => <select id={id} className="a-select" disabled={!canEdit} value={r.code} onChange={(e) => setR({ ...r, code: Number(e.target.value) as 301 | 302 })}><option value={301}>301 - moved for good (best for SEO)</option><option value={302}>302 - temporary</option></select>}</FormRow>
        <FormRow label="Note">{(id) => <input id={id} className="a-input" disabled={!canEdit} value={r.note ?? ""} onChange={(e) => setR({ ...r, note: e.target.value })} />}</FormRow>
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" disabled={!canEdit} checked={r.enabled !== false} onChange={(e) => setR({ ...r, enabled: e.target.checked })} />Active</label>
      </div>
    </Modal>
  );
}

function ImportModal({ site, onClose, onDone }: { site: string; onClose: () => void; onDone: (d: Data) => void }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ imported: number; errors: string[] } | null>(null);
  const run = async () => {
    setBusy(true);
    try {
      const r = (await api<Data & { imported: number; errors: string[] }>("seo/redirects", { query: { site }, body: { action: "import", csv: text, replace } })).data;
      setRes({ imported: r.imported, errors: r.errors }); toast(`${r.imported} redirect(s) imported`);
      if (!r.errors.length) onDone(r);
    } catch (e) { setRes({ imported: 0, errors: [errMsg(e)] }); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Import redirects from CSV" subtitle="Columns: from, to, code (301 or 302), optional enabled, note."
      footer={<><Button variant="ghost" onClick={onClose}>Close</Button><Button variant="primary" loading={busy} disabled={!text.trim()} onClick={() => void run()}>Import</Button></>}>
      <div className="flex flex-col gap-3">
        <input type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
        <textarea className="a-textarea" rows={7} placeholder={"from,to,code\n/old-page,/new-page,301"} value={text} onChange={(e) => setText(e.target.value)} />
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" checked={replace} onChange={(e) => setReplace(e.target.checked)} />Replace all existing redirects (otherwise rules with the same old address are updated and the rest kept)</label>
        {res && <Alert tone={res.errors.length ? "warn" : "ok"} title={`${res.imported} imported`}>{res.errors.length > 0 && <ul className="list-disc pl-5">{res.errors.map((x) => <li key={x}>{x}</li>)}</ul>}</Alert>}
      </div>
    </Modal>
  );
}
