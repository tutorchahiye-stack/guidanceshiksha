"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { Guard, useAdmin } from "../AdminProvider";
import { api, errMsg, useApi, useDebounced } from "../api";
import { Badge, Drawer, EmptyState, FormField, Icon, Modal, PageHeader, useToast } from "../ui";
import { MediaPicker } from "../media/MediaPicker";
import { Help, useWorkSite } from "../site/useWorkSite";
import { useConfirm } from "../site/useConfirm";

type Item = { id: string; shared: boolean; name: string; city: string | null; url: string | null; logoMediaId: string | null; logoUrl: string | null; collegeId: string | null; collegeName: string | null; active: boolean };

export function InstitutesManager() {
  return <Guard feature="content"><Inner /></Guard>;
}

function Inner() {
  const { can } = useAdmin();
  const toast = useToast();
  const ws = useWorkSite();
  const { siteName } = useAdmin();
  const res = useApi<{ items: Item[] }>("institutes", { site: ws.key });
  const [edit, setEdit] = useState<Partial<Item> | null>(null);
  const [bulk, setBulk] = useState(false);
  const [confirm, dialog] = useConfirm();
  const items = res.data?.items ?? [];
  const canEdit = can("content", "edit");
  const canCreate = can("content", "create");

  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); res.reload(); } catch (e) { toast(errMsg(e)); } };
  const move = (i: number, d: -1 | 1) => {
    const ids = items.map((x) => x.id); const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void run(() => api("institutes/reorder", { body: { ids } }), "Order saved");
  };

  return (
    <>
      <PageHeader title="Participating institutes" subtitle="Logos and names shown in the sliding strip on the home page."
        actions={<>{ws.picker}{canCreate && <button type="button" className="a-btn" onClick={() => setBulk(true)}>Add many</button>}{canCreate && <button type="button" className="a-btn a-btn-primary" onClick={() => setEdit({ active: true })}><Icon name="plus" size={16} />Add institute</button>}</>} />
      <div className="mb-3"><Help>Use the arrows to change the order. Hide an institute to remove it from the website without deleting it. Logos are optional: the name is shown without one.</Help></div>
      {res.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{res.error}</p>}
      {!res.loading && items.length === 0 ? <div className="a-card"><EmptyState title={`No institutes yet for ${siteName(ws.key)}`} hint="Add them one by one, or paste many names at once with Add many." /></div> : (
        <ul className="flex flex-col gap-2">
          {items.map((c, i) => (
            <li key={c.id} className="a-card flex flex-wrap items-center gap-3 p-3" style={c.active ? undefined : { opacity: 0.65 }}>
              <div className="flex flex-col gap-1">
                <button type="button" className="a-btn a-btn-icon a-btn-sm" aria-label="Move up" disabled={!canEdit || i === 0} onClick={() => move(i, -1)}><Icon name="up" size={15} /></button>
                <button type="button" className="a-btn a-btn-icon a-btn-sm" aria-label="Move down" disabled={!canEdit || i === items.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={15} /></button>
              </div>
              <div className="grid h-12 w-20 flex-none place-items-center overflow-hidden rounded-md" style={{ background: "var(--a-surface2)", border: "1px solid var(--a-border)" }}>
                {c.logoUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.logoUrl} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} /> : <span className="a-muted text-[10px]">No logo</span>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5"><span className="font-semibold">{c.name}</span>{!c.active && <Badge>Hidden</Badge>}{c.shared && <Badge tone="info">All sites</Badge>}{c.collegeName && <Badge tone="accent">Linked: {c.collegeName}</Badge>}</div>
                <p className="a-muted text-[12.5px]">{[c.city, c.url].filter(Boolean).join(" · ") || "No city or website"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-[12.5px] font-medium"><input type="checkbox" role="switch" className="a-switch" disabled={!canEdit} checked={c.active} onChange={(e) => void run(() => api(`institutes/${c.id}`, { method: "PATCH", body: { active: e.target.checked } }), e.target.checked ? "Shown on website" : "Hidden from website")} />{c.active ? "Shown" : "Hidden"}</label>
                <button type="button" className="a-btn a-btn-sm" disabled={!canEdit} onClick={() => setEdit(c)}><Icon name="edit" size={15} />Edit</button>
                <button type="button" className="a-btn a-btn-sm a-btn-danger" disabled={!can("content", "delete")} onClick={async () => {
                  if (await confirm({ title: "Delete this institute?", body: <p>&ldquo;{c.name}&rdquo; will be removed from the website strip.</p>, confirmLabel: "Delete", danger: true })) void run(() => api(`institutes/${c.id}`, { method: "DELETE" }), "Deleted");
                }}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {edit && <Editor initial={edit} site={ws.key} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); res.reload(); }} />}
      {bulk && <Bulk site={ws.key} onClose={() => setBulk(false)} onDone={() => { setBulk(false); res.reload(); }} />}
      {dialog}
    </>
  );
}

function Editor({ initial, site, onClose, onSaved }: { initial: Partial<Item>; site: string; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const isNew = !initial.id;
  const [f, setF] = useState({ name: initial.name ?? "", city: initial.city ?? "", url: initial.url ?? "", logoUrl: initial.logoUrl ?? null as string | null, logoMediaId: initial.logoMediaId ?? null as string | null, collegeId: initial.collegeId ?? null as string | null, collegeName: initial.collegeName ?? "", active: initial.active ?? true });
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const found = useApi<{ id: string; name: string; city: string | null }[]>(dq.length >= 2 ? "institutes/colleges" : null, { q: dq });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setErr(""); }, [f.name]);

  const save = async () => {
    setBusy(true); setErr("");
    const body = { name: f.name.trim(), city: f.city.trim(), url: f.url.trim(), logoMediaId: f.logoMediaId, collegeId: f.collegeId, active: f.active };
    try {
      if (isNew) await api("institutes", { body, query: { site } }); else await api(`institutes/${initial.id}`, { method: "PATCH", body });
      toast("Saved"); onSaved();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Drawer open onClose={onClose} title={isNew ? "Add institute" : "Edit institute"} footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="button" className="a-btn a-btn-primary" disabled={busy} onClick={() => void save()}>{busy ? "Saving..." : "Save"}</button></>}>
      <div className="flex flex-col gap-4">
        <FormField label="Institute name *">{(id) => <input id={id} className="a-input" maxLength={200} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</FormField>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="City">{(id) => <input id={id} className="a-input" maxLength={80} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />}</FormField>
          <FormField label="Website" hint="Starts with https://">{(id) => <input id={id} className="a-input" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://" />}</FormField>
        </div>
        <MediaPicker label="Logo" help="Square or wide logo on a plain background works best." folder="institutes" site={site} value={f.logoUrl} onChange={(a) => setF({ ...f, logoUrl: a?.url ?? null, logoMediaId: a?.id ?? null })} />
        <div>
          <span className="a-label">Link to a college page (optional)</span>
          {f.collegeId ? (
            <div className="mt-1 flex items-center gap-2"><Badge tone="accent">{f.collegeName || "Linked college"}</Badge><button type="button" className="a-btn a-btn-sm" onClick={() => setF({ ...f, collegeId: null, collegeName: "" })}>Unlink</button></div>
          ) : (
            <>
              <input className="a-input mt-1" type="search" placeholder="Type 2 letters of the college name" aria-label="Search colleges" value={q} onChange={(e) => setQ(e.target.value)} />
              {(found.data ?? []).length > 0 && (
                <ul className="mt-1 max-h-48 overflow-y-auto rounded-lg" style={{ border: "1px solid var(--a-border)" }}>
                  {found.data!.map((c) => <li key={c.id}><button type="button" className="w-full px-3 py-2 text-left hover:bg-[var(--a-surface2)]" onClick={() => { setF({ ...f, collegeId: c.id, collegeName: c.name }); setQ(""); }}>{c.name}{c.city ? <span className="a-muted"> · {c.city}</span> : null}</button></li>)}
                </ul>
              )}
            </>
          )}
        </div>
        <label className="flex items-center gap-3"><input type="checkbox" role="switch" className="a-switch" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /><span className="font-medium">Shown on the website</span></label>
        {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
      </div>
    </Drawer>
  );
}

function Bulk({ site, onClose, onDone }: { site: string; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const go = async () => {
    setBusy(true); setErr("");
    try { const r = await api<{ added: number; skipped: number }>("institutes/bulk", { body: { names: text }, query: { site } }); toast(`${r.data.added} added${r.data.skipped ? `, ${r.data.skipped} skipped (already there)` : ""}`); onDone(); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Add many institutes" subtitle="One per line. Optionally add the city after a comma." footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="button" className="a-btn a-btn-primary" disabled={busy || !text.trim()} onClick={() => void go()}>{busy ? "Adding..." : "Add all"}</button></>}>
      <textarea className="a-textarea" style={{ minHeight: 200 }} aria-label="Institute names" placeholder={"Maharaja Agrasen Institute of Technology, Delhi\nBharati Vidyapeeth College of Engineering, Delhi"} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="a-muted mt-2 text-[12.5px]">Names already in the list are skipped. Add logos afterwards by editing each one.</p>
      {err && <p role="alert" className="mt-2" style={{ color: "var(--a-bad)" }}>{err}</p>}
    </Modal>
  );
}
