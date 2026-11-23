"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { api, errMsg, useApi, useDebounced } from "../api";
import { MediaPicker } from "../media/MediaPicker";
import { Badge, Button, ConfirmDialog, DataTable, Drawer, EmptyState, FormRow, Skeleton, Switch, Tabs, SearchInput, useToast, useUnsavedWarning, type Column } from "../ui";
import { Counter, DESC_MAX, DESC_MIN, InspectPanel, SerpPreview, TITLE_MAX } from "./shared";

type Row = { path: string; label: string; group: string; seo: PageSeo | null };
type PageSeo = { title?: string; description?: string; canonical?: string; ogImage?: string; keywords?: string[]; noindex?: boolean; note?: string };
type Kind = "static" | "college" | "course" | "exam";
const KIND_LABEL: Record<Kind, string> = { static: "Website pages", college: "Colleges", course: "Courses", exam: "Exams" };

export function PagesTab({ site, domain, canEdit }: { site: string; domain: string; canEdit: boolean }) {
  const [kind, setKind] = useState<Kind>("static");
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const L = useApi<{ rows: Row[]; overrides: number }>("seo/pages", { site, kind, q: dq || undefined });
  const [edit, setEdit] = useState<Row | null>(null);
  const cols: Column<Row>[] = [
    { key: "label", header: "Page", primary: true, render: (r) => <div><p className="font-semibold">{r.label}</p><p className="a-muted text-[12px]">{r.path}</p></div> },
    { key: "group", header: kind === "college" ? "City" : "Group", render: (r) => r.group },
    { key: "seo", header: "SEO", render: (r) => r.seo ? <span className="flex flex-wrap gap-1"><Badge tone="ok">Custom</Badge>{r.seo.noindex && <Badge tone="warn">Hidden from Google</Badge>}</span> : <span className="a-muted">Automatic</span> },
  ];
  return (
    <>
      <Tabs label="Page type" tabs={(Object.keys(KIND_LABEL) as Kind[]).map((k) => ({ key: k, label: KIND_LABEL[k] }))} value={kind} onChange={(k) => { setKind(k); setQ(""); }} variant="pill" />
      <p className="a-muted my-3 text-[13px]">Pick a page and set its own title, description and share image. Pages you leave on <b>Automatic</b> keep the text the website generates. {L.data ? `${L.data.overrides} custom page(s) on this site.` : ""}</p>
      {kind !== "static" && <div className="mb-3"><SearchInput value={q} onChange={setQ} placeholder={`Search ${KIND_LABEL[kind].toLowerCase()} by name`} /></div>}
      {L.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      {L.loading && !L.data ? <Skeleton rows={6} /> : (
        <DataTable caption="Pages" rows={L.data?.rows ?? []} columns={cols} getId={(r) => r.path} pageSize={25} onRowClick={setEdit} empty={<EmptyState title="Nothing found" hint="Try a different search." />} />
      )}
      {edit && <PageDrawer key={edit.path} site={site} domain={domain} row={edit} canEdit={canEdit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); L.reload(); }} />}
    </>
  );
}

function PageDrawer({ site, domain, row, canEdit, onClose, onSaved }: { site: string; domain: string; row: Row; canEdit: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const s = row.seo ?? {};
  const [f, setF] = useState({ title: s.title ?? "", description: s.description ?? "", canonical: s.canonical ?? "", ogImage: s.ogImage ?? "", keywords: (s.keywords ?? []).join(", "), noindex: !!s.noindex, note: s.note ?? "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const initial = JSON.stringify(f);
  const [init] = useState(initial);
  const dirty = JSON.stringify(f) !== init;
  useUnsavedWarning(dirty);
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const save = async () => {
    setBusy(true); setErr("");
    try {
      await api("seo/pages", { method: "PUT", query: { site }, body: { path: row.path, title: f.title, description: f.description, canonical: f.canonical, ogImage: f.ogImage, keywords: f.keywords.split(",").map((x) => x.trim()).filter(Boolean), noindex: f.noindex, note: f.note } });
      toast("Saved. Live on the website now."); onSaved();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const reset = async () => {
    try { await api("seo/pages", { method: "DELETE", query: { site, path: row.path } }); toast("Back to automatic"); onSaved(); } catch (e) { setErr(errMsg(e)); }
  };
  const dis = !canEdit;
  return (
    <Drawer open onClose={() => (dirty ? setConfirm(true) : onClose())} title={row.label} subtitle={<>{row.path} - <a className="underline" href={row.path} target="_blank" rel="noopener noreferrer">open page</a></>}
      footer={<>
        {row.seo && canEdit && <button type="button" className="a-btn mr-auto" onClick={() => void reset()}>Back to automatic</button>}
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        {canEdit && <Button variant="primary" loading={busy} onClick={() => void save()}>Save</Button>}
      </>}>
      {err && <p role="alert" className="mb-3" style={{ color: "var(--a-bad)" }}>{err}</p>}
      {!canEdit && <p className="a-muted mb-3">You can look but not change (needs the SEO permission).</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <FormRow label="Page title" help="Blank = automatic. The site name is added after it.">{(id) => <input id={id} className="a-input" disabled={dis} value={f.title} onChange={(e) => set({ title: e.target.value })} />}</FormRow>
          <Counter n={f.title.length} min={20} max={TITLE_MAX} />
          <FormRow label="Meta description" help={`Blank = automatic. Aim for ${DESC_MIN}-${DESC_MAX} characters.`}>{(id) => <textarea id={id} className="a-textarea" rows={3} disabled={dis} value={f.description} onChange={(e) => set({ description: e.target.value })} />}</FormRow>
          <Counter n={f.description.length} min={DESC_MIN} max={DESC_MAX} />
          <MediaPicker label="Share image (WhatsApp, Facebook, X)" accept="image" folder="seo" site={site} value={f.ogImage || null} disabled={dis} onChange={(a) => set({ ogImage: a?.url ?? "" })} help="1200 x 630 works best. Blank = automatic." />
          <FormRow label="Keywords (comma separated)">{(id) => <input id={id} className="a-input" disabled={dis} value={f.keywords} onChange={(e) => set({ keywords: e.target.value })} />}</FormRow>
          <FormRow label="Canonical URL" help="Only when this page duplicates another one. Blank = the page's own address.">{(id) => <input id={id} className="a-input" disabled={dis} value={f.canonical} placeholder={`https://${domain}${row.path}`} onChange={(e) => set({ canonical: e.target.value })} />}</FormRow>
          <Switch checked={f.noindex} onChange={(v) => set({ noindex: v })} disabled={dis} label="Hide this page from Google (noindex)" help="Also removes it from sitemap.xml." />
          <FormRow label="Internal note">{(id) => <input id={id} className="a-input" disabled={dis} value={f.note} onChange={(e) => set({ note: e.target.value })} placeholder="Why this page is customised (only admins see this)" />}</FormRow>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <SerpPreview title={f.title || row.label} description={f.description} domain={domain} path={row.path} />
          <InspectPanel site={site} path={row.path} />
        </div>
      </div>
      <ConfirmDialog open={confirm} title="Discard changes?" message="You have unsaved changes." confirmLabel="Discard" onCancel={() => setConfirm(false)} onConfirm={onClose} />
    </Drawer>
  );
}
