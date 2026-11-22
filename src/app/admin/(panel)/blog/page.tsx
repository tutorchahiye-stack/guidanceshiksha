"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { api, errMsg, openAdminUrl } from "@/components/admin/api";
import { SiteBadge } from "@/components/admin/badges";
import { normalizeBlocks } from "@/components/admin/blog/blocks";
import { PostEditor, blankPost, type PostRow } from "@/components/admin/blog/PostEditor";
import { useList } from "@/components/admin/useList";
import { Badge, BulkBar, ConfirmDialog, CrudScreen, DataTable, FilterSelect, Icon, PageHeader, SearchInput, Tabs, fmtDate, useToast, type Column, type CrudCfg } from "@/components/admin/ui";

export default function BlogPage() {
  return <Guard feature="content"><Blog /></Guard>;
}

function Blog() {
  const [tab, setTab] = useState<"posts" | "notices">("posts");
  return (
    <>
      <PageHeader title="Blog, news & notices" subtitle="Write posts with the block editor and SEO checklist, and manage the notice board (IPU and Guidance tabs)." />
      <Tabs label="Content type" tabs={[{ key: "posts", label: "Blog & news" }, { key: "notices", label: "Notices" }]} value={tab} onChange={setTab} />
      <div className="mt-3">{tab === "posts" ? <Posts /> : <Notices />}</div>
    </>
  );
}

const STATUS_TONE: Record<string, "ok" | "warn" | "neutral" | "info"> = { published: "ok", scheduled: "info", draft: "warn", archived: "neutral" };

function Posts() {
  const { can, sites } = useAdmin();
  const toast = useToast();
  const L = useList<any>("content/posts", { sort: "updatedAt" });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [delIds, setDelIds] = useState<string[] | null>(null);
  const [edit, setEdit] = useState<PostRow | null>(null);
  const canEdit = can("content", "edit");
  const open = async (r: any) => {
    try {
      const f = (await api<PostRow>(`content/posts/${r.id}`)).data;
      setEdit({ ...f, siteKey: f.siteKey ?? "all", slugTouched: true, body: normalizeBlocks(f.body), tags: f.tags ?? [] });
    } catch (e) { toast(errMsg(e)); }
  };
  const bulk = async (patch: Record<string, string | boolean>, msg: string) => {
    try { await api("content/posts/bulk", { body: { ids: Array.from(sel), action: "update", patch } }); toast(msg); setSel(new Set()); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const del = async (ids: string[]) => {
    try { await api("content/posts/bulk", { body: { ids, action: "delete" } }); toast("Deleted"); setDelIds(null); setSel(new Set()); setEdit(null); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const cols: Column<any>[] = [
    { key: "title", header: "Post", primary: true, sortKey: "title", render: (r) => <div><p className="font-semibold">{r.title}</p><p className="a-muted text-[12px]">/{r.slug}{r.noindex ? " - noindex" : ""}</p></div> },
    { key: "type", header: "Type", sortKey: "type", render: (r) => r.type },
    { key: "site", header: "Site", render: (r) => <SiteBadge site={r.siteKey} /> },
    { key: "status", header: "Status", sortKey: "status", render: (r) => <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{r.status}{r.status === "scheduled" && r.scheduledAt ? ` ${fmtDate(r.scheduledAt)}` : ""}</Badge> },
    { key: "upd", header: "Updated", sortKey: "updatedAt", render: (r) => fmtDate(r.updatedAt) },
  ];
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search title, slug or excerpt" />
        <FilterSelect label="Type" all="All types" value={L.filters.type ?? ""} onChange={(v) => L.setFilter("type", v)} options={[{ value: "blog", label: "Blog" }, { value: "news", label: "News" }]} />
        <FilterSelect label="Status" all="All statuses" value={L.filters.status ?? ""} onChange={(v) => L.setFilter("status", v)} options={["draft", "scheduled", "published", "archived"]} />
        {can("content", "export") && <button type="button" className="a-btn" onClick={() => openAdminUrl("blog/export", { type: L.filters.type, status: L.filters.status }, true)}><Icon name="download" size={16} />Export CSV</button>}
        {can("content", "create") && <button type="button" className="a-btn a-btn-primary" onClick={() => setEdit(blankPost(sites.length === 1 ? sites[0] : "all"))}><Icon name="plus" size={16} />New post</button>}
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <BulkBar count={sel.size} onClear={() => setSel(new Set())}>
        {canEdit && <>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ status: "published" }, "Published")}>Publish</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ status: "draft" }, "Moved to drafts")}>Unpublish</button>
          <button type="button" className="a-btn a-btn-sm" onClick={() => void bulk({ status: "archived" }, "Archived")}>Archive</button>
        </>}
        {can("content", "delete") && <button type="button" className="a-btn a-btn-sm a-btn-danger" onClick={() => setDelIds(Array.from(sel))}>Delete</button>}
      </BulkBar>
      <DataTable caption="Posts" rows={L.rows} columns={cols} getId={(r) => r.id} selectable={canEdit} selected={sel} onSelectedChange={setSel} onRowClick={(r) => void open(r)} server={L.server} />
      <ConfirmDialog open={!!delIds} danger title={`Delete ${delIds?.length ?? 0} post(s)?`} message="They are removed from the website. This cannot be undone." confirmLabel="Delete" onCancel={() => setDelIds(null)} onConfirm={() => delIds && void del(delIds)} />
      <PostEditor edit={edit} setEdit={setEdit} canEdit={edit?.id ? canEdit : can("content", "create")} canDelete={can("content", "delete")} canSeo={can("seo", "edit")} onSaved={() => { setEdit(null); L.reload(); }} onDelete={(id) => setDelIds([id])} />
    </>
  );
}

const toLocal = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

function Notices() {
  const { sites, siteName } = useAdmin();
  const own = (r: any) => !r.externalId;
  const cfg: CrudCfg = {
    noun: "notice", path: "content/notices", sort: "publishedAt", dir: "desc", search: "Search notices", subtitle: "The notice board on the home page and /notices", hideHeader: true, csv: false, feature: "content",
    bulk: [{ label: "Pin", patch: { pinned: true } }, { label: "Unpin", patch: { pinned: false } }, { label: "Show", patch: { status: "published" } }, { label: "Hide", patch: { status: "archived" } }],
    columns: [
      { key: "title", header: "Notice", primary: true, sortKey: "title", render: (r) => <div><p className="font-semibold">{r.pinned && <Badge tone="accent">Pinned</Badge>} {r.title}</p><p className="a-muted text-[12px]">{r.category}</p></div> },
      { key: "src", header: "Type", sortKey: "category", render: (r) => <span className="flex flex-wrap gap-1"><Badge tone={r.source === "IPU" ? "info" : "accent"}>{r.source}</Badge>{r.externalId && <Badge tone="neutral">Auto-fetched</Badge>}</span> },
      { key: "site", header: "Site", render: (r) => <SiteBadge site={r.siteKey} /> },
      { key: "date", header: "Date", sortKey: "publishedAt", render: (r) => fmtDate(r.publishedAt) },
      { key: "status", header: "Status", sortKey: "status", render: (r) => <Badge tone={r.status === "published" ? "ok" : "neutral"}>{r.status === "archived" ? "hidden" : r.status}</Badge> },
    ],
    filters: [
      { key: "source", label: "Type", all: "All types", options: [{ value: "IPU", label: "IPU notices" }, { value: "Guidance", label: "Guidance notices" }, { value: "NTA", label: "NTA" }] },
      { key: "status", label: "Status", all: "All statuses", options: [{ value: "published", label: "Shown" }, { value: "archived", label: "Hidden" }, { value: "draft", label: "Draft" }] },
    ],
    fields: [
      { name: "_auto", label: "Auto-fetched IPU notice", wide: true, showIf: (r) => !!r.externalId, custom: (r) => <p className="a-muted">This notice is fetched from the IPU website, so title and link are read-only. Use Status = Archived to hide it, or pin it.</p>, toBody: () => undefined },
      { name: "siteKey", label: "Show on", showIf: (r) => !r.id, custom: (r, set) => (
        <select className="a-select" value={r.siteKey ?? ""} onChange={(e) => set({ siteKey: e.target.value })}><option value="">Choose...</option><option value="all">All sites</option>{sites.map((s) => <option key={s} value={s}>{siteName(s)}</option>)}</select>
      ), toBody: (r) => (r.siteKey === "all" ? null : r.siteKey || undefined) },
      { name: "title", label: "Title", req: true, wide: true, showIf: own },
      { name: "source", label: "Notice type", type: "select", req: true, showIf: own, hint: "Decides which tab of the public notice board it appears in.", options: [{ value: "Guidance", label: "Guidance notice" }, { value: "IPU", label: "IPU notice" }, { value: "NTA", label: "NTA notice" }] },
      { name: "category", label: "Category", type: "select", req: true, showIf: own, options: ["Admission", "Examination", "Counselling", "General", "Update"].map((v) => ({ value: v, label: v })) },
      { name: "url", label: "Link (page or PDF)", type: "url", req: true, wide: true, showIf: own },
      { name: "summary", label: "Summary", type: "textarea", wide: true, showIf: own },
      { name: "publishedAt", label: "Date", showIf: own, custom: (r, set) => <input className="a-input" type="datetime-local" value={toLocal(r.publishedAt)} onChange={(e) => set({ publishedAt: e.target.value })} />, toBody: (r) => (r.publishedAt ? new Date(r.publishedAt).toISOString() : undefined) },
      { name: "status", label: "Status", type: "select", req: true, options: [{ value: "published", label: "Shown" }, { value: "archived", label: "Hidden" }, { value: "draft", label: "Draft" }] },
      { name: "pinned", label: "Pin to the top of the notice board", type: "checkbox" },
    ],
    blank: () => ({ siteKey: sites.length === 1 ? sites[0] : "", title: "", source: "Guidance", category: "General", url: "", status: "published", pinned: false, publishedAt: new Date().toISOString() }),
  };
  return <CrudScreen cfg={cfg} />;
}
