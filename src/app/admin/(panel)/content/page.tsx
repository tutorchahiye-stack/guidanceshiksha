"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { ContentBadge, SiteBadge, siteCols, useScope } from "@/components/admin/badges";
import { api, errMsg, uploadFile, useApi } from "@/components/admin/api";
import { ENTITIES, STATUS_OPTS, blocksToText, fromLocalInput, isScheduled, slugify, textToBlocks, toLocalInput, uiStatus, type Entity, type Field, type Row } from "@/components/admin/content-config";
import { useList } from "@/components/admin/useList";
import { Badge, Button, ConfirmDialog, DataTable, Drawer, EmptyState, FilterBar, FilterSelect, FormRow, Icon, Modal, PageHeader, SearchInput, Tabs, Toolbar, useUnsavedWarning, fmtDate, fmtDateTime, useToast, type Column } from "@/components/admin/ui";

export default function ContentPage() {
  return <Guard feature="content"><Content /></Guard>;
}

function Content() {
  const { can } = useAdmin();
  const qs = useSearchParams();
  const fromUrl = qs.get("tab");
  const [tab, setTab] = useState(ENTITIES.some((e) => e.key === fromUrl) ? (fromUrl as string) : ENTITIES[0].key);
  const ent = ENTITIES.find((e) => e.key === tab)!;
  return (
    <>
      <PageHeader title="Website content" subtitle="Notices, news, blog, FAQs, downloads, testimonials, banners and partners. Changes go live on the public site immediately." />
      <Tabs label="Content type" tabs={ENTITIES.map((e) => ({ key: e.key, label: e.tab }))} value={tab} onChange={(k) => { setTab(k); try { window.history.replaceState(null, "", `?tab=${k}`); } catch { /* ignore */ } }} />
      <div className="mt-3"><EntityList key={ent.key} ent={ent} canCreate={can("content", "create")} canEdit={can("content", "edit")} canDelete={can("content", "delete")} /></div>
    </>
  );
}

function EntityList({ ent, canCreate, canEdit, canDelete }: { ent: Entity; canCreate: boolean; canEdit: boolean; canDelete: boolean }) {
  const { sites, me, site: curSite } = useAdmin();
  const toast = useToast();
  const L = useList<Row>(`content/${ent.path}`, { sort: ent.sort, dir: ent.dir, extra: ent.fixed ? Object.fromEntries(Object.entries(ent.fixed).map(([k, v]) => [k, String(v)])) : undefined });
  const scope = useScope();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<{ row: Row; isNew: boolean } | null>(null);
  const [live, setLive] = useState(false);
  const [delIds, setDelIds] = useState<string[] | null>(null);

  const startNew = () => {
    const blank: Row = { siteKey: curSite !== "all" ? curSite : sites.length === 1 ? sites[0] : "", status: "published", published: true, active: true, pinned: false, leadGated: false, sortOrder: 0, rating: "5", category: ent.key === "notices" ? "General" : "", source: "Guidance", tone: "navy", url: ent.key === "notices" ? "/notices" : "", href: "", cta: "", fileType: "pdf" };
    if (ent.key === "notices") blank.publishedAt = new Date().toISOString();
    setEdit({ row: blank, isNew: true });
  };
  const open = async (r: Row) => {
    try {
      const full = (await api<Row>(`content/${ent.path}/${r.id}`)).data;
      setEdit({ row: { ...full, status: ent.statusFilter ? uiStatus(full) : full.status, bodyText: blocksToText(full.body) }, isNew: false });
    } catch (e) { toast(errMsg(e)); }
  };
  const bulk = async (patch: Record<string, boolean | string>, label: string) => {
    try { await api(`content/${ent.path}/bulk`, { body: { ids: Array.from(sel), action: "update", patch } }); toast(`${label}: ${sel.size} item(s)`); setSel(new Set()); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const del = async (ids: string[]) => {
    try { await api(`content/${ent.path}/bulk`, { body: { ids, action: "delete" } }); toast("Deleted"); setDelIds(null); setSel(new Set()); setEdit(null); L.reload(); } catch (e) { toast(errMsg(e)); }
  };

  const site: Column<Row> = { key: "site", header: "Site", render: (r) => <SiteBadge site={r.siteKey} /> };
  const pub = (r: Row) => <Badge tone={r.published ? "ok" : "neutral"}>{r.published ? "Shown" : "Hidden"}</Badge>;
  const cols: Column<Row>[] = useMemo(() => {
    switch (ent.key) {
      case "notices": return [
        { key: "title", header: "Title", primary: true, sortKey: "title", render: (r) => (<div><p className="font-semibold">{r.pinned && <Badge tone="accent">Pinned</Badge>} {r.title}</p><p className="a-muted text-[12px]">{r.category}</p></div>) },
        site,
        { key: "source", header: "Source", render: (r) => (r.externalId ? <Badge tone="info">IPU auto-fetched</Badge> : <Badge>{r.source}</Badge>) },
        { key: "status", header: "Status", sortKey: "status", render: (r) => <span className="flex flex-wrap items-center gap-1"><ContentBadge s={uiStatus(r)} />{isScheduled(r) && <span className="a-muted text-[11.5px]">{fmtDate(r.publishedAt)}</span>}</span> },
        { key: "publishedAt", header: "Published", sortKey: "publishedAt", render: (r) => fmtDate(r.publishedAt) },
      ];
      case "news": case "blog": return [
        { key: "title", header: "Title", primary: true, sortKey: "title", render: (r) => (<div><p className="font-semibold">{r.title}</p><p className="a-muted text-[12px]">/{r.slug}</p></div>) },
        site, { key: "category", header: "Category", render: (r) => r.category ?? "-" },
        { key: "status", header: "Status", sortKey: "status", render: (r) => <span className="flex flex-wrap items-center gap-1"><ContentBadge s={uiStatus(r)} />{isScheduled(r) && <span className="a-muted text-[11.5px]">{fmtDate(r.publishedAt)}</span>}</span> },
        { key: "updatedAt", header: "Updated", sortKey: "updatedAt", render: (r) => fmtDate(r.updatedAt) },
      ];
      case "faqs": return [
        { key: "question", header: "Question", primary: true, sortKey: "question", render: (r) => <p className="font-semibold">{r.question}</p> }, site,
        { key: "category", header: "Category", sortKey: "category" }, { key: "sortOrder", header: "Order", sortKey: "sortOrder" }, { key: "published", header: "Visible", render: pub },
      ];
      case "downloads": return [
        { key: "title", header: "Title", primary: true, sortKey: "title", render: (r) => (<div><p className="font-semibold">{r.title}</p><p className="a-muted text-[12px]">{r.sizeLabel ?? ""}</p></div>) }, site,
        { key: "category", header: "Category", render: (r) => r.category ?? "-" }, { key: "fileType", header: "Type", render: (r) => String(r.fileType).toUpperCase() },
        { key: "downloadCount", header: "Downloads", sortKey: "downloadCount" }, { key: "published", header: "Visible", render: pub },
      ];
      case "testimonials": return [
        { key: "name", header: "Student", primary: true, sortKey: "name", render: (r) => (<div><p className="font-semibold">{r.name}</p><p className="a-muted text-[12px]">{r.role}</p></div>) }, site,
        { key: "rating", header: "Rating", render: (r) => (r.rating ? "★".repeat(r.rating) : "-") }, { key: "text", header: "Review", hideOnCard: true, render: (r) => <span className="line-clamp-2 max-w-[360px]">{r.text}</span> }, { key: "published", header: "Visible", render: pub },
      ];
      case "banners": return [
        { key: "title", header: "Banner", primary: true, render: (r) => (<div className="flex items-center gap-2">{r.imageUrl ? <img src={r.imageUrl} alt="" className="h-9 w-16 rounded object-cover" /> : <span className="h-9 w-16 rounded" style={{ background: "var(--a-surface2)" }} />}<div><p className="font-semibold">{r.title || r.alt}</p><p className="a-muted text-[12px]">{r.href}</p></div></div>) },
        site, { key: "sortOrder", header: "Order", sortKey: "sortOrder" },
        { key: "schedule", header: "Schedule", render: (r) => (r.startsAt || r.endsAt ? `${r.startsAt ? fmtDateTime(r.startsAt) : "now"} → ${r.endsAt ? fmtDateTime(r.endsAt) : "no end"}` : "Always") },
        { key: "active", header: "On", render: (r) => <Badge tone={r.active ? "ok" : "neutral"}>{r.active ? "On" : "Off"}</Badge> },
      ];
      default: return [
        { key: "name", header: "Institute", primary: true, sortKey: "name", render: (r) => (<div className="flex items-center gap-2">{r.logoUrl ? <img src={r.logoUrl} alt="" className="h-8 w-8 rounded object-contain" /> : null}<p className="font-semibold">{r.name}</p></div>) },
        site, { key: "city", header: "City", render: (r) => r.city ?? "-" }, { key: "sortOrder", header: "Order", sortKey: "sortOrder" },
        { key: "active", header: "Visible", render: (r) => <Badge tone={r.active ? "ok" : "neutral"}>{r.active ? "Shown" : "Hidden"}</Badge> },
      ];
    }
  }, [ent.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Toolbar
        left={<FilterBar activeCount={Object.values(L.filters).filter(Boolean).length} onClear={() => { Object.keys(L.filters).forEach((k) => L.setFilter(k, "")); }}>
          <SearchInput value={L.q} onChange={L.setQ} placeholder={ent.search} />
          {ent.statusFilter && <FilterSelect label="Status" all="All statuses" value={L.filters.status ?? ""} onChange={(v) => L.setFilter("status", v)} options={STATUS_OPTS.filter((s) => s.value !== "scheduled")} />}
          {ent.publishedFilter && <FilterSelect label="Visibility" all="Any visibility" value={L.filters.published ?? ""} onChange={(v) => L.setFilter("published", v)} options={[{ value: "true", label: "Shown" }, { value: "false", label: "Hidden" }]} />}
          {ent.key === "banners" && <FilterSelect label="State" all="Any state" value={L.filters.active ?? ""} onChange={(v) => L.setFilter("active", v)} options={[{ value: "true", label: "On" }, { value: "false", label: "Off" }]} />}
          {ent.key === "notices" && <FilterSelect label="Category" all="All categories" value={L.filters.category ?? ""} onChange={(v) => L.setFilter("category", v)} options={["Admission", "Examination", "Counselling", "General", "Update"]} />}
        </FilterBar>}
        right={<>
          {ent.key === "notices" && canCreate && <Button icon="download" onClick={() => setLive(true)}>IPU live notices</Button>}
          {canCreate && <Button variant="primary" icon="plus" onClick={startNew}>New {ent.noun}</Button>}
        </>} />
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <DataTable caption={ent.tab} rows={L.rows} columns={cols} getId={(r) => r.id} selectable={canEdit} selected={sel} onSelectedChange={setSel} onRowClick={(r) => void open(r)} server={L.server}
        bulk={canEdit ? <>{ent.bulk.map((b) => <Button key={b.label} size="sm" onClick={() => void bulk(b.patch, b.label)}>{b.label}</Button>)}{canDelete && <Button size="sm" variant="danger" onClick={() => setDelIds(Array.from(sel))}>Delete</Button>}</> : undefined}
        rowActions={(r) => [{ label: "Edit", onClick: () => void open(r) }, { label: "Delete", danger: true, hidden: !canDelete, onClick: () => setDelIds([r.id]) }]}
        empty={<EmptyState icon="content" title={`No ${ent.tab.toLowerCase()}${scope.where} yet`} hint={scope.all ? undefined : `Nothing for ${scope.name} yet (items shown on all sites appear here too).`} action={canCreate ? <Button variant="primary" icon="plus" onClick={startNew}>New {ent.noun}</Button> : undefined} />} />
      <ConfirmDialog open={!!delIds} danger title={`Delete ${delIds?.length ?? 0} ${ent.noun}(s)?`} message="They are removed from the website. This cannot be undone." confirmLabel="Delete" onCancel={() => setDelIds(null)} onConfirm={() => delIds && void del(delIds)} />
      {live && <LiveNotices onClose={() => setLive(false)} onImported={L.reload} />}
      {edit && <Editor ent={ent} row={edit.row} isNew={edit.isNew} canEdit={edit.isNew ? canCreate : canEdit} canDelete={canDelete} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); L.reload(); }} onDelete={(id) => setDelIds([id])} meSites={me.sites.map((s) => ({ key: s.key, name: s.name }))} />}
    </>
  );
}

function Editor({ ent, row: initial, isNew, canEdit, canDelete, onClose, onSaved, onDelete, meSites }: { ent: Entity; row: Row; isNew: boolean; canEdit: boolean; canDelete: boolean; onClose: () => void; onSaved: () => void; onDelete: (id: string) => void; meSites: { key: string; name: string }[] }) {
  const { can, canAt } = useAdmin();
  const toast = useToast();
  const [row, setRow] = useState<Row>(initial);
  const dirty = JSON.stringify(row) !== JSON.stringify(initial);
  useUnsavedWarning(dirty);
  const close = () => { if (!dirty || window.confirm("You have unsaved changes. Close without saving?")) onClose(); };
  const [tab, setTab] = useState<"content" | "seo">("content");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (p: Row) => setRow((r) => ({ ...r, ...p }));
  const canSeo = can("seo", "edit");
  const writable = meSites.filter((s) => canAt(s.key as any, "content", "create"));
  const canAll = writable.length === meSites.length && meSites.length > 1;
  const hasSeo = ent.fields.some((f) => f.group === "seo");

  const save = async () => {
    setErr("");
    for (const f of ent.fields) if (f.req && !String(row[f.name] ?? "").trim()) return setErr(`${f.label} is required.`);
    if (isNew && !row.siteKey) return setErr("Choose which site this is for.");
    const b: Row = { ...ent.fixed };
    for (const f of ent.fields) {
      const v = row[f.name];
      switch (f.type) {
        case "checkbox": b[f.name] = !!v; break;
        case "number": b[f.name] = v === "" || v == null ? (f.name === "readMins" ? null : 0) : Number(v); break;
        case "datetime": if (v !== undefined) b[f.name] = v || null; break;
        case "blocks": b.body = textToBlocks(row.bodyText ?? ""); break;
        case "status": break;
        case "select": b[f.name] = f.name === "rating" ? Number(v) || null : v; break;
        case "image": case "file": b[f.name] = v ? String(v) : null; if (f.keyName) b[f.keyName] = row[f.keyName] || null; break;
        default: { const s = typeof v === "string" ? v.trim() : v; b[f.name] = s === "" || s === undefined ? (f.req ? "" : null) : s; }
      }
    }
    if (ent.key === "downloads") { b.fileType = row.fileType || "pdf"; b.sizeLabel = row.sizeLabel || null; b.storageBucket = row.storageBucket || null; }
    if (ent.key === "news" || ent.key === "blog") { b.slug = row.slug || (isNew ? slugify(row.title) : undefined); if (!b.slug) delete b.slug; }
    const st = row.status as string;
    if (ent.statusFilter) {
      if (st === "scheduled") {
        if (!row.publishedAt || new Date(row.publishedAt).getTime() <= Date.now()) return setErr("Pick a future publish date to schedule.");
        b.status = "published";
      } else if (st === "published") { b.status = "published"; if (!row.publishedAt || new Date(row.publishedAt).getTime() > Date.now()) b.publishedAt = new Date().toISOString(); }
      else { b.status = st; if (!row.publishedAt) delete b.publishedAt; }
    }
    if (isNew) b.siteKey = row.siteKey === "all" ? "all" : row.siteKey;
    setBusy(true);
    try {
      if (isNew) await api(`content/${ent.path}`, { body: b });
      else await api(`content/${ent.path}/${row.id}`, { method: "PATCH", body: b });
      toast(!isNew ? "Saved" : "Added");
      onSaved();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  const fields = ent.fields.filter((f) => (f.group ?? "content") === tab);
  return (
    <Drawer open onClose={close} title={isNew ? `New ${ent.noun}` : String(row.title ?? row.name ?? row.question ?? row.alt ?? ent.noun)} subtitle={isNew ? undefined : (row.externalId ? "Auto-fetched from IPU: your edits are kept on the next sync" : undefined)}
      footer={<>
        {!isNew && canDelete && <Button variant="danger" className="mr-auto" onClick={() => onDelete(row.id)}>Delete</Button>}
        <Button onClick={close}>Cancel</Button>
        {canEdit && <Button variant="primary" loading={busy} onClick={() => void save()}>{ent.statusFilter ? (row.status === "published" ? "Publish" : row.status === "scheduled" ? "Schedule" : "Save") : "Save"}</Button>}
      </>}>
      <div className="flex flex-col gap-4">
        {hasSeo && <Tabs label="Editor sections" tabs={[{ key: "content", label: "Content" }, { key: "seo", label: "SEO" }]} value={tab} onChange={setTab} />}
        <div className="grid gap-3 sm:grid-cols-2">
          {tab === "content" && (
            <div className="sm:col-span-2">
              {isNew ? (
                <FormRow label="Site" required help="Which website this item appears on.">{(id) => (
                  <select id={id} className="a-select" value={row.siteKey} onChange={(e) => set({ siteKey: e.target.value })}>
                    <option value="">Choose a site...</option>
                    {writable.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
                    {canAll && <option value="all">All sites</option>}
                  </select>
                )}</FormRow>
              ) : <div className="flex items-center gap-2"><span className="a-label">Site</span><SiteBadge site={row.siteKey} /></div>}
            </div>
          )}
          {fields.map((f) => (
            <div key={f.name} className={f.wide || f.type === "textarea" || f.type === "blocks" || f.type === "image" || f.type === "file" ? "sm:col-span-2" : ""}>
              <FieldInput f={f} row={row} set={set} disabled={!canEdit || (f.group === "seo" && !canSeo)} ent={ent} />
            </div>
          ))}
          {tab === "seo" && (
            <div className="a-card p-3 sm:col-span-2" style={{ boxShadow: "none" }} aria-label="Search preview">
              <p className="a-muted text-[12px]">/{row.slug || slugify(row.title ?? "")}</p>
              <p className="font-semibold" style={{ color: "var(--a-info)" }}>{row.seoTitle || row.title || "SEO title"}</p>
              <p className="a-muted">{row.seoDescription || row.excerpt || "Meta description preview."}</p>
            </div>
          )}
          {tab === "seo" && !canSeo && <p className="a-muted sm:col-span-2">You have read-only SEO access.</p>}
        </div>
        {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
      </div>
    </Drawer>
  );
}

function FieldInput({ f, row, set, disabled, ent }: { f: Field; row: Row; set: (p: Row) => void; disabled: boolean; ent: Entity }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const v = row[f.name];
  if (f.type === "checkbox") {
    return <label className="flex min-h-[36px] items-center gap-2.5 text-[13.5px]"><input type="checkbox" className="a-check" disabled={disabled} checked={!!v} onChange={(e) => set({ [f.name]: e.target.checked })} />{f.label}</label>;
  }
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await uploadFile(file, { kind: f.type === "image" ? "image" : "file", folder: ent.key, site: row.siteKey && row.siteKey !== "all" ? row.siteKey : undefined });
      set({ [f.name]: r.url, ...(f.keyName ? { [f.keyName]: r.key } : {}), ...(f.type === "file" ? { sizeLabel: r.sizeLabel, fileType: r.fileType, storageBucket: "public-assets" } : {}) });
      toast("File uploaded");
    } catch (e) { toast(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <FormRow label={f.label} help={f.hint} required={f.req}>{(id) => {
      switch (f.type) {
        case "textarea": return <textarea id={id} className="a-textarea" disabled={disabled} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value })} />;
        case "blocks": return <textarea id={id} className="a-textarea" style={{ minHeight: 220 }} disabled={disabled} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value })} />;
        case "select": return <select id={id} className="a-select" disabled={disabled} value={String(v ?? "")} onChange={(e) => set({ [f.name]: e.target.value })}>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
        case "status": return (
          <select id={id} className="a-select" disabled={disabled} value={String(v ?? "draft")} onChange={(e) => set({ [f.name]: e.target.value })}>
            {STATUS_OPTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        );
        case "number": return <input id={id} className="a-input" type="number" disabled={disabled} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value })} />;
        case "datetime": return <input id={id} className="a-input" type="datetime-local" disabled={disabled} value={toLocalInput(v)} onChange={(e) => set({ [f.name]: fromLocalInput(e.target.value) })} />;
        case "image": return (
          <div className="flex flex-col gap-2">
            {v ? <img src={String(v)} alt="" className="max-h-32 w-auto max-w-full self-start rounded-lg border object-contain" style={{ borderColor: "var(--a-border)" }} /> : null}
            <div className="flex flex-wrap items-center gap-2">
              <label className="a-btn" style={disabled ? { opacity: 0.45 } : undefined}><Icon name="upload" size={16} />{busy ? "Uploading..." : v ? "Replace image" : "Upload image"}<input id={id} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden disabled={disabled || busy} onChange={(e) => void pick(e.target.files?.[0])} /></label>
              {v ? <button type="button" className="a-btn a-btn-ghost" disabled={disabled} onClick={() => set({ [f.name]: "", ...(f.keyName ? { [f.keyName]: "" } : {}) })}>Remove</button> : null}
            </div>
          </div>
        );
        case "file": return (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="a-btn" style={disabled ? { opacity: 0.45 } : undefined}><Icon name="upload" size={16} />{busy ? "Uploading..." : "Upload file"}<input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" hidden disabled={disabled || busy} onChange={(e) => void pick(e.target.files?.[0])} /></label>
              {row.sizeLabel && <span className="a-muted text-[12px]">{String(row.fileType).toUpperCase()} - {row.sizeLabel}</span>}
            </div>
            <input id={id} className="a-input" placeholder="https://... (or upload above)" disabled={disabled} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value, ...(f.keyName ? { [f.keyName]: "" } : {}) })} />
          </div>
        );
        default: return <input id={id} className="a-input" disabled={disabled} value={v ?? ""} onChange={(e) => set({ [f.name]: e.target.value })} />;
      }
    }}</FormRow>
  );
}

type LiveNotice = { id: string; title: string; date: string; url: string; category: string; imported: boolean; pinned: boolean };

/** Notices fetched live from the IPU site: read-only until imported (then editable, pinnable, badge "IPU auto-fetched"). */
function LiveNotices({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const { site, sites } = useAdmin();
  const toast = useToast();
  const res = useApi<LiveNotice[]>("content/notices/live");
  const [target, setTarget] = useState<string>(site !== "all" ? site : sites[0] ?? "");
  const imp = async (n: LiveNotice, pinned: boolean) => {
    try { await api("content/notices/live", { body: { id: n.id, siteKey: target, pinned } }); toast(pinned ? "Imported and pinned" : "Imported"); void res.reload(); onImported(); } catch (e) { toast(errMsg(e)); }
  };
  return (
    <Modal open onClose={onClose} title="IPU live notices" subtitle="Fetched from the official GGSIPU admission notices page"
      footer={<button type="button" className="a-btn" onClick={onClose}>Close</button>}>
      <div className="mb-3 flex items-center gap-2"><label htmlFor="live-site" className="a-label">Import to</label>
        <select id="live-site" className="a-select" style={{ width: "auto" }} value={target} onChange={(e) => setTarget(e.target.value)}>{sites.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
      {res.loading && <p className="a-muted">Fetching...</p>}
      {res.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{res.error}</p>}
      {res.data && res.data.length === 0 && <p className="a-muted">Nothing fetched (the IPU page may be unreachable). The public site falls back to its curated list.</p>}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {(res.data ?? []).slice(0, 25).map((n) => (
          <li key={n.id} className="flex flex-wrap items-center gap-2 rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
            <span className="min-w-0 flex-1 basis-48"><Badge tone="info">IPU auto-fetched</Badge> <span className="font-medium">{n.title}</span><span className="a-muted block text-[12px]">{n.date} - {n.category}</span></span>
            {n.imported ? <Badge tone="ok">{n.pinned ? "Imported, pinned" : "Imported"}</Badge> : (
              <span className="flex gap-1"><button type="button" className="a-btn a-btn-sm" onClick={() => void imp(n, false)}>Import</button><button type="button" className="a-btn a-btn-sm a-btn-primary" onClick={() => void imp(n, true)}>Import & pin</button></span>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
}
