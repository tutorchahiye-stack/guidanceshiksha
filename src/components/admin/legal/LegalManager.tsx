"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Guard, useAdmin } from "../AdminProvider";
import { api, errMsg, useApi } from "../api";
import { Badge, EmptyState, FormField, Icon, Modal, PageHeader, Tabs, useToast } from "../ui";
import { Help, useWorkSite } from "../site/useWorkSite";
import { useConfirm } from "../site/useConfirm";

type Block = { h?: string; p?: string[]; list?: string[] };
type ListItem = { id: string; slug: string; title: string; version: number; published: boolean; standard: boolean; updatedAt: string; blocks: number };
type ListData = { items: ListItem[]; missingStandard: { slug: string; title: string }[] };
type PageData = { page: { id: string; slug: string; title: string; description: string | null; body: Block[]; version: number; published: boolean; standard: boolean; updatedAt: string }; versions: { id: string; version: number; title: string; note: string | null; by: string | null; createdAt: string; blocks: number; body: Block[] }[] };

type El = { id: number; t: "h" | "p" | "list"; text: string };
let uid = 1;
const toEls = (blocks: Block[]): El[] => blocks.flatMap((b) => [
  ...(b.h ? [{ id: uid++, t: "h" as const, text: b.h }] : []),
  ...(b.p ?? []).map((p) => ({ id: uid++, t: "p" as const, text: p })),
  ...(b.list?.length ? [{ id: uid++, t: "list" as const, text: b.list.join("\n") }] : []),
]);
const toBlocks = (els: El[]): Block[] => {
  const out: Block[] = [];
  let cur: Block | null = null;
  for (const e of els) {
    const text = e.text.trim();
    if (!text) continue;
    if (e.t === "h") { cur = { h: text }; out.push(cur); continue; }
    if (!cur || cur.list) { cur = {}; out.push(cur); }
    if (e.t === "p") (cur.p ??= []).push(text);
    else cur.list = text.split("\n").map((x) => x.trim()).filter(Boolean);
  }
  return out;
};

const dt = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Renders text with [label](url) as links (preview only). */
function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]*)\]\(([^)]*)\)/g)) {
    parts.push(text.slice(last, m.index));
    parts.push(<a key={m.index} href={m[2]} className="underline" style={{ color: "var(--a-accent)" }} onClick={(e) => e.preventDefault()}>{m[1] || m[2]}</a>);
    last = (m.index ?? 0) + m[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</>;
}

export function LegalManager() {
  return <Guard feature="content"><Inner /></Guard>;
}

function Inner() {
  const { can } = useAdmin();
  const toast = useToast();
  const ws = useWorkSite();
  const { siteName } = useAdmin();
  const res = useApi<ListData>("legal", { site: ws.key });
  const [openId, setOpenId] = useState<string | null>(null);
  const [newPage, setNewPage] = useState(false);
  const canCreate = can("content", "create");

  const createStd = async (s: { slug: string; title: string }) => {
    try { const r = await api<{ id: string }>("legal", { body: { slug: s.slug, title: s.title, body: [{ h: s.title, p: ["Write your text here."] }], published: false }, query: { site: ws.key } }); toast("Page created (hidden until you publish it)"); res.reload(); setOpenId(r.data.id); }
    catch (e) { toast(errMsg(e)); }
  };

  if (openId) return <Editor id={openId} onBack={() => { setOpenId(null); res.reload(); }} />;
  return (
    <>
      <PageHeader title="Legal pages" subtitle="Privacy policy, terms, refund policy, disclaimer and any other page you need." actions={<>{ws.picker}{canCreate && <button type="button" className="a-btn a-btn-primary" onClick={() => setNewPage(true)}><Icon name="plus" size={16} />New page</button>}</>} />
      <div className="mb-3"><Help title="Good to know">Every save keeps the older text in the history, so you can always go back. The &ldquo;last updated&rdquo; date on the website changes by itself.</Help></div>
      {res.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{res.error}</p>}
      <div className="flex flex-col gap-3">
        {(res.data?.items ?? []).map((p) => (
          <div key={p.id} className="a-card flex flex-wrap items-center gap-3 p-3 sm:p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="a-h2">{p.title}</h3>
                <Badge tone={p.published ? "ok" : "warn"}>{p.published ? "Visible" : "Hidden"}</Badge>
                {!p.standard && <Badge tone="info">Custom page</Badge>}
              </div>
              <p className="a-muted text-[12.5px]">/{p.slug} · version {p.version} · updated {dt(p.updatedAt)}</p>
            </div>
            <button type="button" className="a-btn" onClick={() => setOpenId(p.id)}><Icon name="edit" size={15} />Open</button>
          </div>
        ))}
        {(res.data?.missingStandard ?? []).map((s) => (
          <div key={s.slug} className="a-card flex flex-wrap items-center gap-3 p-3 sm:p-4" style={{ borderStyle: "dashed" }}>
            <div className="min-w-0 flex-1"><h3 className="a-h2">{s.title}</h3><p className="a-muted text-[12.5px]">Not created for this site yet.</p></div>
            <button type="button" className="a-btn" disabled={!canCreate} onClick={() => void createStd(s)}>Create</button>
          </div>
        ))}
        {!res.loading && !res.data?.items.length && !res.data?.missingStandard.length && <div className="a-card"><EmptyState title={`No pages for ${siteName(ws.key)}`} /></div>}
      </div>
      {newPage && <NewPage site={ws.key} onClose={() => setNewPage(false)} onCreated={(id) => { setNewPage(false); setOpenId(id); }} />}
    </>
  );
}

function NewPage({ site, onClose, onCreated }: { site: string; onClose: () => void; onCreated: (id: string) => void }) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const auto = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const go = async () => {
    setBusy(true);
    try { const r = await api<{ id: string }>("legal", { body: { slug: slug || auto(title), title, body: [{ h: title, p: ["Write your text here."] }], published: false }, query: { site } }); toast("Page created. It stays hidden until you make it visible."); onCreated(r.data.id); }
    catch (e) { toast(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="New page" footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="button" className="a-btn a-btn-primary" disabled={busy || title.trim().length < 2} onClick={() => void go()}>Create page</button></>}>
      <div className="flex flex-col gap-3">
        <FormField label="Page title" hint="For example: Cookie Policy">{(id) => <input id={id} className="a-input" value={title} maxLength={160} onChange={(e) => { setTitle(e.target.value); if (!slug) { /* keep auto */ } }} />}</FormField>
        <FormField label="Web address" hint={`The page will open at /${slug || auto(title) || "cookie-policy"}`}>{(id) => <input id={id} className="a-input" value={slug} placeholder={auto(title)} maxLength={80} onChange={(e) => setSlug(e.target.value.toLowerCase())} />}</FormField>
      </div>
    </Modal>
  );
}

function Editor({ id, onBack }: { id: string; onBack: () => void }) {
  const toast = useToast();
  const { can } = useAdmin();
  const [confirm, dialog] = useConfirm();
  const res = useApi<PageData>(`legal/${id}`);
  const [tab, setTab] = useState<"edit" | "preview" | "history">("edit");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [els, setEls] = useState<El[]>([]);
  const [published, setPublished] = useState(true);
  const [note, setNote] = useState("");
  const [orig, setOrig] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const canEdit = can("content", "edit");
  const page = res.data?.page;

  useEffect(() => {
    if (!page) return;
    setTitle(page.title); setDesc(page.description ?? ""); setEls(toEls(page.body)); setPublished(page.published); setNote("");
    setOrig(JSON.stringify([page.title, page.description ?? "", toBlocks(toEls(page.body)), page.published]));
  }, [page]);
  const current = JSON.stringify([title, desc, toBlocks(els), published]);
  const dirty = !!page && current !== orig;
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const update = (i: number, text: string) => setEls((l) => l.map((x, j) => (j === i ? { ...x, text } : x)));
  const move = (i: number, d: -1 | 1) => setEls((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const c = [...l]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const add = (t: El["t"]) => setEls((l) => [...l, { id: uid++, t, text: "" }]);

  const save = async () => {
    setBusy(true); setErr("");
    try {
      await api(`legal/${id}`, { method: "PATCH", body: { title, description: desc || null, body: toBlocks(els), published: page?.standard ? true : published, note: note || undefined } });
      toast("Saved. The page on the website is updated.");
      res.reload();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const restore = async (v: number) => {
    if (!(await confirm({ title: `Restore version ${v}?`, body: <p>The text of version {v} becomes the current page. Your present text stays in the history as a version, nothing is lost.</p>, confirmLabel: "Restore" }))) return;
    try { await api(`legal/${id}/restore`, { body: { version: v } }); toast(`Version ${v} restored`); setTab("edit"); res.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const remove = async () => {
    if (!(await confirm({ title: "Delete this page?", body: <p>&ldquo;{title}&rdquo; will be removed from the website.</p>, confirmLabel: "Delete page", danger: true }))) return;
    try { await api(`legal/${id}`, { method: "DELETE" }); toast("Page deleted"); onBack(); } catch (e) { toast(errMsg(e)); }
  };
  const goBack = async () => { if (!dirty || (await confirm({ title: "Leave without saving?", body: <p>Your changes on this page have not been saved.</p>, confirmLabel: "Leave" }))) onBack(); };

  const preview = useMemo(() => toBlocks(els), [els]);

  if (res.error) return <div className="a-card p-6"><p role="alert" style={{ color: "var(--a-bad)" }}>{res.error}</p><button type="button" className="a-btn mt-3" onClick={onBack}>Back</button></div>;
  if (!page) return <div className="a-card a-muted p-6">Loading...</div>;

  return (
    <>
      <PageHeader title={page.title} subtitle={`/${page.slug} · version ${page.version} · last updated ${dt(page.updatedAt)}`}
        actions={<><button type="button" className="a-btn" onClick={() => void goBack()}>Back to list</button>{!page.standard && can("content", "delete") && <button type="button" className="a-btn a-btn-danger" onClick={() => void remove()}>Delete page</button>}</>} />
      <Tabs label="Page sections" value={tab} onChange={setTab} tabs={[{ key: "edit", label: "Edit" }, { key: "preview", label: "Preview" }, { key: "history", label: "History", count: res.data?.versions.length }]} />
      <div className="mt-4 flex flex-col gap-4 pb-1">
        {tab === "edit" && (
          <>
            <div className="a-card grid gap-3 p-4 sm:grid-cols-2">
              <FormField label="Page title">{(i) => <input id={i} className="a-input" disabled={!canEdit} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />}</FormField>
              <FormField label="Short description (for Google)">{(i) => <input id={i} className="a-input" disabled={!canEdit} maxLength={400} value={desc} onChange={(e) => setDesc(e.target.value)} />}</FormField>
              {page.standard ? <p className="a-muted text-[12.5px] sm:col-span-2">This standard page is always visible on the website.</p> : (
                <label className="flex items-center gap-3 sm:col-span-2"><input type="checkbox" role="switch" className="a-switch" disabled={!canEdit} checked={published} onChange={(e) => setPublished(e.target.checked)} /><span className="font-medium">{published ? "Visible on the website" : "Hidden (nobody can open it)"}</span></label>
              )}
            </div>
            <Help title="Writing tips">Use <b>Heading</b> for section titles, <b>Paragraph</b> for text and <b>Bullet list</b> (one point per line) for lists. To add a link, press &ldquo;Add link&rdquo; on a paragraph or list.</Help>
            <ol className="flex flex-col gap-2">
              {els.map((e, i) => (
                <li key={e.id} className="a-card p-3">
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone={e.t === "h" ? "accent" : e.t === "p" ? "neutral" : "info"}>{e.t === "h" ? "Heading" : e.t === "p" ? "Paragraph" : "Bullet list (one per line)"}</Badge>
                    <span className="ml-auto flex gap-1">
                      <button type="button" className="a-btn a-btn-icon a-btn-sm" aria-label="Move up" disabled={!canEdit || i === 0} onClick={() => move(i, -1)}><Icon name="up" size={15} /></button>
                      <button type="button" className="a-btn a-btn-icon a-btn-sm" aria-label="Move down" disabled={!canEdit || i === els.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={15} /></button>
                      <button type="button" className="a-btn a-btn-icon a-btn-sm a-btn-danger" aria-label="Remove this block" disabled={!canEdit} onClick={() => setEls((l) => l.filter((_, j) => j !== i))}><Icon name="trash" size={15} /></button>
                    </span>
                  </div>
                  <Editable el={e} disabled={!canEdit} onChange={(t) => update(i, t)} />
                </li>
              ))}
            </ol>
            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className="a-btn" onClick={() => add("h")}><Icon name="plus" size={15} />Heading</button>
                <button type="button" className="a-btn" onClick={() => add("p")}><Icon name="plus" size={15} />Paragraph</button>
                <button type="button" className="a-btn" onClick={() => add("list")}><Icon name="plus" size={15} />Bullet list</button>
              </div>
            )}
          </>
        )}

        {tab === "preview" && (
          <article className="a-card mx-auto w-full max-w-3xl p-5 sm:p-8">
            <h1 className="text-2xl font-bold">{title || "Untitled"}</h1>
            <p className="a-muted mb-4 text-[12.5px]">Last updated: {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            {preview.length === 0 && <p className="a-muted">Nothing to show yet.</p>}
            {preview.map((b, i) => (
              <section key={i} className="mb-4">
                {b.h && <h2 className="mb-1.5 text-lg font-semibold">{b.h}</h2>}
                {b.p?.map((p, j) => <p key={j} className="mb-2 leading-relaxed"><Rich text={p} /></p>)}
                {b.list && <ul className="list-disc pl-6 leading-relaxed">{b.list.map((x, j) => <li key={j}><Rich text={x} /></li>)}</ul>}
              </section>
            ))}
          </article>
        )}

        {tab === "history" && (
          <div className="a-card divide-y" style={{ borderColor: "var(--a-border)" }}>
            {(res.data?.versions ?? []).map((v) => (
              <div key={v.id} className="flex flex-wrap items-center gap-3 p-3" style={{ borderColor: "var(--a-border)" }}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Version {v.version}{v.version === page.version && <Badge tone="ok"> Current</Badge>}</p>
                  <p className="a-muted text-[12.5px]">{dt(v.createdAt)}{v.by ? ` · ${v.by}` : ""} · {v.blocks} sections{v.note ? ` · ${v.note}` : ""}</p>
                </div>
                {v.version !== page.version && <button type="button" className="a-btn a-btn-sm" disabled={!canEdit} onClick={() => void restore(v.version)}>Restore this version</button>}
              </div>
            ))}
          </div>
        )}

        {tab !== "history" && (
          <div className="sticky bottom-0 z-30 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3" style={{ background: "var(--a-surface)", borderColor: "var(--a-border)", boxShadow: "0 -4px 16px rgb(0 0 0 / .08)" }}>
            {err ? <p role="alert" className="mr-auto text-[12.5px]" style={{ color: "var(--a-bad)" }}>{err}</p> : <span className="a-muted mr-auto text-[12.5px]">{dirty ? "You have unsaved changes" : "All changes saved"}</span>}
            <input className="a-input" style={{ width: 220, maxWidth: "100%" }} placeholder="What changed? (optional)" aria-label="Note for the history" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} disabled={!canEdit} />
            <button type="button" className="a-btn a-btn-primary" disabled={!canEdit || !dirty || busy} onClick={() => void save()}>{busy ? "Saving..." : "Save and update website"}</button>
          </div>
        )}
      </div>
      {dialog}
    </>
  );
}

function Editable({ el, disabled, onChange }: { el: El; disabled: boolean; onChange: (t: string) => void }) {
  const ref = useRef<HTMLTextAreaElement | HTMLInputElement>(null);
  const [link, setLink] = useState<{ text: string; url: string } | null>(null);
  const insert = () => {
    if (!link || !link.url.trim()) return;
    const md = `[${link.text.trim() || link.url.trim()}](${link.url.trim()})`;
    const t = ref.current as HTMLTextAreaElement | null;
    const pos = t?.selectionStart ?? el.text.length;
    onChange(el.text.slice(0, pos) + md + el.text.slice(pos));
    setLink(null);
  };
  return (
    <div className="flex flex-col gap-2">
      {el.t === "h" ? (
        <input ref={ref as any} className="a-input" style={{ fontWeight: 600 }} disabled={disabled} maxLength={200} value={el.text} onChange={(e) => onChange(e.target.value)} aria-label="Heading text" placeholder="Heading" />
      ) : (
        <textarea ref={ref as any} className="a-textarea" style={{ minHeight: el.t === "list" ? 110 : 80 }} disabled={disabled} value={el.text} onChange={(e) => onChange(e.target.value)} aria-label={el.t === "p" ? "Paragraph text" : "List items, one per line"} placeholder={el.t === "p" ? "Write the paragraph" : "One point per line"} />
      )}
      {el.t !== "h" && !disabled && (link ? (
        <div className="flex flex-wrap gap-2">
          <input className="a-input" style={{ flex: "1 1 140px", width: "auto" }} placeholder="Link text" aria-label="Link text" value={link.text} onChange={(e) => setLink({ ...link, text: e.target.value })} />
          <input className="a-input" style={{ flex: "2 1 200px", width: "auto" }} placeholder="https://... or /page or mailto:..." aria-label="Link address" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
          <button type="button" className="a-btn a-btn-primary a-btn-sm" onClick={insert}>Insert</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => setLink(null)}>Cancel</button>
        </div>
      ) : <div><button type="button" className="a-btn a-btn-sm" onClick={() => setLink({ text: "", url: "" })}><Icon name="link" size={14} />Add link</button></div>)}
    </div>
  );
}
