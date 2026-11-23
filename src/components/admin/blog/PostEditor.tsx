"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useRef, useState } from "react";
import { useAdmin } from "../AdminProvider";
import { api, errMsg, openAdminUrl } from "../api";
import { MediaPicker } from "../media/MediaPicker";
import { Button, ConfirmDialog, Drawer, FormRow, Tabs, useToast, useUnsavedWarning } from "../ui";
import { BlockEditor } from "./BlockEditor";
import { blocksHtml, readMinutes, wordCount, type Block } from "./blocks";
import { DESC_MAX, DESC_MIN, TITLE_MAX, seoChecks, seoScore } from "./seo";

export type PostRow = Record<string, any>;
const slugify = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const toLocal = (iso: string | null | undefined) => { if (!iso) return ""; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const CATS = ["Admission Guide", "Exams", "Colleges", "Courses", "Scholarships", "News", "Counselling"];
const STATUS = [{ value: "draft", label: "Draft" }, { value: "scheduled", label: "Scheduled" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }];
const tone = (s: string) => (s === "pass" ? "var(--a-ok)" : s === "warn" ? "var(--a-warn)" : "var(--a-bad)");

export const blankPost = (siteKey: string, type: "news" | "blog" = "blog"): PostRow => ({ siteKey, type, title: "", slug: "", slugTouched: false, excerpt: "", body: [], category: "", tags: [], authorName: "", status: "draft", publishedAt: "", scheduledAt: "", seoTitle: "", seoDescription: "", ogImage: "", canonicalUrl: "", focusKeyword: "", noindex: false, schemaType: "" });

export function PostEditor({ edit, setEdit, canEdit, canDelete, canSeo, onSaved, onDelete }: { edit: PostRow | null; setEdit: (p: PostRow | null) => void; canEdit: boolean; canDelete: boolean; canSeo: boolean; onSaved: () => void; onDelete: (id: string) => void }) {
  if (!edit) return null;
  return <Editor key={edit.id || "new"} edit={edit} setEdit={setEdit} canEdit={canEdit} canDelete={canDelete} canSeo={canSeo} onSaved={onSaved} onDelete={onDelete} />;
}

function Editor({ edit, setEdit, canEdit, canDelete, canSeo, onSaved, onDelete }: { edit: PostRow; setEdit: (p: PostRow | null) => void; canEdit: boolean; canDelete: boolean; canSeo: boolean; onSaved: () => void; onDelete: (id: string) => void }) {
  const toast = useToast();
  const { sites, siteName } = useAdmin();
  const [tab, setTab] = useState<"content" | "settings" | "seo">("content");
  const [err, setErr] = useState("");
  const [slugMsg, setSlugMsg] = useState("");
  const set = (p: PostRow) => setEdit({ ...edit, ...p });
  const initial = useRef(JSON.stringify(edit));
  const dirty = JSON.stringify(edit) !== initial.current;
  useUnsavedWarning(dirty);
  const [confirmClose, setConfirmClose] = useState(false);
  const close = () => { if (dirty) setConfirmClose(true); else setEdit(null); };
  const body: Block[] = edit.body ?? [];
  const featured = body.find((b) => b.featured)?.img;
  const content = body.filter((b) => !b.featured);
  const setFeatured = (img: { src: string; alt: string } | null) => set({ body: [...(img?.src ? [{ img, featured: true } as Block] : []), ...content] });
  const setContent = (c: Block[]) => set({ body: [...(featured ? [{ img: featured, featured: true } as Block] : []), ...c] });
  const slug = edit.slugTouched || edit.id ? edit.slug : slugify(edit.title);
  const checks = useMemo(() => seoChecks({
    title: edit.title, slug, focusKeyword: edit.focusKeyword ?? "", seoTitle: edit.seoTitle ?? "", seoDescription: edit.seoDescription ?? "", excerpt: edit.excerpt ?? "", ogImage: edit.ogImage ?? "",
    featuredAlt: featured?.alt ?? "", featuredImage: featured?.src ?? "", body: content,
  }), [edit.title, slug, edit.focusKeyword, edit.seoTitle, edit.seoDescription, edit.excerpt, edit.ogImage, featured, content]);
  const score = seoScore(checks);
  const metaTitle = edit.seoTitle || edit.title;
  const metaDesc = edit.seoDescription || edit.excerpt || "";
  const html = useMemo(() => blocksHtml(content), [content]);
  const siteOpts = [{ value: "all", label: "All sites" }, ...sites.map((s) => ({ value: s, label: siteName(s) }))];

  const checkSlug = async () => {
    try { const r = (await api<any>("blog/slug-check", { query: { slug, siteKey: edit.siteKey, exceptId: edit.id } })).data; setSlugMsg(r.available ? "This address is free." : `Already used. Try "${r.suggestion}".`); if (!r.available && r.suggestion) set({ slug: r.suggestion, slugTouched: true }); } catch (e) { setSlugMsg(errMsg(e)); }
  };
  const save = async (statusOverride?: string) => {
    setErr("");
    if (edit.title.trim().length < 2) { setTab("content"); setErr("Title is required"); return; }
    const status = statusOverride ?? edit.status;
    if (status === "scheduled" && !edit.scheduledAt) { setTab("settings"); setErr("Pick the date and time to publish"); return; }
    const payload: any = {
      type: edit.type, title: edit.title.trim(), slug: slug || undefined, excerpt: edit.excerpt || null, body, category: edit.category || null, readMins: readMinutes(content), status,
      publishedAt: edit.publishedAt ? new Date(edit.publishedAt).toISOString() : undefined, scheduledAt: status === "scheduled" && edit.scheduledAt ? new Date(edit.scheduledAt).toISOString() : null,
      tags: edit.tags ?? [], authorName: edit.authorName || null,
      seoTitle: edit.seoTitle || null, seoDescription: edit.seoDescription || null, ogImage: edit.ogImage || null, canonicalUrl: edit.canonicalUrl || null, focusKeyword: edit.focusKeyword || null, noindex: !!edit.noindex, schemaType: edit.schemaType || null,
    };
    if (!edit.id) payload.siteKey = edit.siteKey === "all" ? null : edit.siteKey;
    try {
      if (edit.id) await api(`content/posts/${edit.id}`, { method: "PATCH", body: payload }); else await api("content/posts", { body: payload });
      toast(status === "published" ? "Published" : "Saved");
      onSaved();
    } catch (e) { setErr(errMsg(e)); }
  };
  const dis = !canEdit;
  const [copyTo, setCopyTo] = useState("");
  const duplicate = async (target?: string) => {
    try {
      const r = (await api<{ slug: string }>("blog/duplicate", { body: { id: edit.id, siteKey: target || undefined } })).data;
      toast(`Copied as a draft: /${r.slug}`);
      onSaved();
    } catch (e) { setErr(errMsg(e)); }
  };
  const livePath = `/${edit.type === "news" ? "news" : "blog"}/${edit.slug}`;

  return (
    <Drawer open onClose={close} title={edit.id ? edit.title || "Post" : "New post"} subtitle={`${wordCount(content)} words - ${readMinutes(content)} min read - SEO score ${score}/100`}
      footer={<>
        {edit.id && canDelete && <button type="button" className="a-btn a-btn-danger mr-auto" onClick={() => onDelete(edit.id)}>Delete</button>}
        {edit.id && <button type="button" className="a-btn" onClick={() => openAdminUrl("blog/preview", { id: edit.id })}>Preview{edit.status === "published" ? "" : " draft"}</button>}
        <Button variant="ghost" onClick={close}>Cancel</Button>
        {canEdit && <button type="button" className="a-btn" onClick={() => void save()}>Save</button>}
        {canEdit && edit.status !== "published" && <button type="button" className="a-btn a-btn-primary" onClick={() => void save("published")}>Publish now</button>}
      </>}>
      <Tabs label="Post sections" tabs={[{ key: "content", label: "Content" }, { key: "settings", label: "Settings" }, { key: "seo", label: `SEO (${score})` }]} value={tab} onChange={setTab} />
      {err && <p role="alert" className="mt-3" style={{ color: "var(--a-bad)" }}>{err}</p>}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          {tab === "content" && <>
            <FormRow label="Title (H1) *">{(id) => <input id={id} className="a-input" disabled={dis} value={edit.title} onChange={(e) => set({ title: e.target.value })} />}</FormRow>
            <MediaPicker label="Featured image" accept="image" folder="blog" site={edit.siteKey !== "all" ? edit.siteKey : undefined} value={featured?.src ?? null} disabled={dis} onChange={(a) => setFeatured(a && a.url ? { src: a.url, alt: featured?.alt || a.alt || "" } : null)} />
            {featured?.src && <FormRow label="Featured image alt text *" help="Describe the image for screen readers and search engines.">{(id) => <input id={id} className="a-input" disabled={dis} value={featured.alt} onChange={(e) => setFeatured({ src: featured.src, alt: e.target.value })} />}</FormRow>}
            <FormRow label="Excerpt (short summary)" help="Shown in lists and used as the meta description when empty.">{(id) => <textarea id={id} className="a-textarea" rows={3} disabled={dis} value={edit.excerpt ?? ""} onChange={(e) => set({ excerpt: e.target.value })} />}</FormRow>
            <BlockEditor blocks={content} onChange={setContent} site={edit.siteKey !== "all" ? edit.siteKey : undefined} />
          </>}
          {tab === "settings" && <>
            <FormRow label="Show on">{(id) => <select id={id} className="a-select" disabled={dis || !!edit.id} value={edit.siteKey ?? "all"} onChange={(e) => set({ siteKey: e.target.value })}>{siteOpts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>}</FormRow>
            <FormRow label="Type">{(id) => <select id={id} className="a-select" disabled={dis} value={edit.type} onChange={(e) => set({ type: e.target.value })}><option value="blog">Blog / guide</option><option value="news">News</option></select>}</FormRow>
            <FormRow label="Web address (slug)" help={slugMsg || "Created from the title. Avoid changing it after publishing."}>{(id) => (
              <div className="flex gap-2"><input id={id} className="a-input" disabled={dis} value={slug} onChange={(e) => set({ slug: slugify(e.target.value), slugTouched: true })} /><button type="button" className="a-btn" onClick={() => void checkSlug()}>Check</button></div>
            )}</FormRow>
            <FormRow label="Category">{(id) => <input id={id} className="a-input" list="post-cats" disabled={dis} value={edit.category ?? ""} onChange={(e) => set({ category: e.target.value })} />}</FormRow>
            <datalist id="post-cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
            <FormRow label="Tags (comma separated)">{(id) => <input id={id} className="a-input" disabled={dis} value={(edit.tags ?? []).join(", ")} onChange={(e) => set({ tags: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })} />}</FormRow>
            <FormRow label="Author name">{(id) => <input id={id} className="a-input" disabled={dis} value={edit.authorName ?? ""} onChange={(e) => set({ authorName: e.target.value })} placeholder="Guidance Shiksha Team" />}</FormRow>
            <FormRow label="Status">{(id) => <select id={id} className="a-select" disabled={dis} value={edit.status} onChange={(e) => set({ status: e.target.value })}>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>}</FormRow>
            {edit.status === "scheduled" && <FormRow label="Publish on *" help="The post goes live at this time.">{(id) => <input id={id} className="a-input" type="datetime-local" disabled={dis} value={toLocal(edit.scheduledAt)} onChange={(e) => set({ scheduledAt: e.target.value })} />}</FormRow>}
            {edit.id && <div className="a-card flex flex-col gap-2 p-3">
              <p className="a-label">Copy this post</p>
              <div className="flex flex-wrap gap-2">
                <select aria-label="Copy to site" className="a-select" style={{ width: "auto" }} value={copyTo} onChange={(e) => setCopyTo(e.target.value)}>
                  <option value="">Same site</option>{siteOpts.filter((o) => o.value !== (edit.siteKey ?? "all")).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <button type="button" className="a-btn" onClick={() => void duplicate(copyTo)}>Duplicate as draft</button>
              </div>
              <p className="a-muted text-[12px]">Creates an unpublished copy with a new web address. Use it to show the same post on another site.</p>
              {edit.status === "published" && <a className="underline text-[13px]" href={livePath} target="_blank" rel="noopener noreferrer">Open on the website</a>}
            </div>}
            {edit.status === "published" && <FormRow label="Published date">{(id) => <input id={id} className="a-input" type="datetime-local" disabled={dis} value={toLocal(edit.publishedAt)} onChange={(e) => set({ publishedAt: e.target.value })} />}</FormRow>}
          </>}
          {tab === "seo" && <>
            {!canSeo && <p className="a-muted">You can read the SEO fields but not change them (needs the SEO permission).</p>}
            <FormRow label="Focus keyword" help="The one phrase this post should rank for.">{(id) => <input id={id} className="a-input" disabled={dis || !canSeo} value={edit.focusKeyword ?? ""} onChange={(e) => set({ focusKeyword: e.target.value })} />}</FormRow>
            <FormRow label={`Meta title (${metaTitle.length}/${TITLE_MAX})`}>{(id) => <input id={id} className="a-input" disabled={dis || !canSeo} value={edit.seoTitle ?? ""} placeholder={edit.title} onChange={(e) => set({ seoTitle: e.target.value })} aria-describedby="t-count" />}</FormRow>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded" style={{ background: "var(--a-surface2)" }}><div className="h-full" style={{ width: `${Math.min(100, (metaTitle.length / TITLE_MAX) * 100)}%`, background: metaTitle.length > TITLE_MAX ? "var(--a-bad)" : "var(--a-ok)" }} /></div>
            <FormRow label={`Meta description (${metaDesc.length}/${DESC_MAX})`} help={`Aim for ${DESC_MIN}-${DESC_MAX} characters.`}>{(id) => <textarea id={id} className="a-textarea" rows={3} disabled={dis || !canSeo} value={edit.seoDescription ?? ""} placeholder={edit.excerpt ?? ""} onChange={(e) => set({ seoDescription: e.target.value })} />}</FormRow>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded" style={{ background: "var(--a-surface2)" }}><div className="h-full" style={{ width: `${Math.min(100, (metaDesc.length / DESC_MAX) * 100)}%`, background: metaDesc.length > DESC_MAX || metaDesc.length < DESC_MIN ? "var(--a-warn)" : "var(--a-ok)" }} /></div>
            <FormRow label="Canonical URL" help="Only set when this content is first published somewhere else.">{(id) => <input id={id} className="a-input" type="url" disabled={dis || !canSeo} value={edit.canonicalUrl ?? ""} onChange={(e) => set({ canonicalUrl: e.target.value })} />}</FormRow>
            <MediaPicker label="Social share image (OG)" accept="image" folder="blog" value={edit.ogImage || featured?.src || null} disabled={dis || !canSeo} onChange={(a) => set({ ogImage: a?.url ?? "" })} help="Defaults to the featured image." />
            <FormRow label="Structured data type">{(id) => <select id={id} className="a-select" disabled={dis || !canSeo} value={edit.schemaType ?? ""} onChange={(e) => set({ schemaType: e.target.value })}><option value="">Automatic</option>{["Article", "NewsArticle", "BlogPosting", "FAQPage", "HowTo"].map((t) => <option key={t}>{t}</option>)}</select>}</FormRow>
            <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" disabled={dis || !canSeo} checked={!!edit.noindex} onChange={(e) => set({ noindex: e.target.checked })} />Hide from search engines (noindex)</label>
          </>}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="a-card p-3">
            <p className="a-label mb-1">Search result preview</p>
            <p className="truncate text-[12.5px]" style={{ color: "var(--a-muted)" }}>example.com / {edit.type === "news" ? "news" : "guides"} / {slug || "your-post"}</p>
            <p className="text-[17px] leading-snug" style={{ color: "#1a0dab" }}>{(metaTitle || "Post title").slice(0, 70)}</p>
            <p className="text-[13px]" style={{ color: "var(--a-muted)" }}>{(metaDesc || "Your meta description appears here.").slice(0, 170)}</p>
          </div>
          {tab === "seo" && (
            <div className="a-card p-3">
              <p className="font-semibold">SEO score: <span style={{ color: score >= 80 ? "var(--a-ok)" : score >= 50 ? "var(--a-warn)" : "var(--a-bad)" }}>{score}/100</span></p>
              <ul className="mt-2 flex flex-col gap-1.5 text-[13px]">
                {checks.map((c) => <li key={c.key} className="flex gap-2"><span aria-hidden="true" style={{ color: tone(c.state), fontWeight: 700 }}>{c.state === "pass" ? "✓" : c.state === "warn" ? "!" : "✗"}</span><span><b>{c.label}</b>{c.state !== "pass" && <span className="a-muted"> - {c.tip}</span>}</span></li>)}
              </ul>
            </div>
          )}
          <div className="a-card p-3">
            <p className="a-label mb-2">Live preview</p>
            {featured?.src && /* eslint-disable-next-line @next/next/no-img-element */ <img src={featured.src} alt={featured.alt} style={{ maxWidth: "100%", borderRadius: 8 }} />}
            <h2 className="a-h1 mt-2">{edit.title || "Untitled"}</h2>
            {edit.excerpt && <p className="a-muted mt-1">{edit.excerpt}</p>}
            <div className="post-preview mt-3 text-[14px] leading-relaxed [&_blockquote]:border-l-4 [&_blockquote]:pl-3 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_table]:w-full [&_td]:border [&_td]:p-1 [&_th]:border [&_th]:p-1 [&_ul]:list-disc [&_ul]:pl-5 [&_a]:underline" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      </div>
      <ConfirmDialog open={confirmClose} title="Discard changes?" message="You have unsaved changes to this post." confirmLabel="Discard" onCancel={() => setConfirmClose(false)} onConfirm={() => setEdit(null)} />
    </Drawer>
  );
}
