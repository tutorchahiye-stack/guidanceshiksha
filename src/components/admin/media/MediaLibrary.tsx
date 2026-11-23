"use client";
import { useEffect, useState } from "react";
import { useAdmin } from "../AdminProvider";
import { api, errMsg, useApi, useDebounced } from "../api";
import { Badge, Drawer, EmptyState, FilterSelect, Icon, Modal, PageHeader, SearchInput, useToast } from "../ui";
import { useConfirm } from "../site/useConfirm";
import { useWorkSite } from "../site/useWorkSite";
import { CHECKER, Thumb, UploadBox, fileSize, type MediaAsset } from "./media-shared";

export function MediaLibrary() {
  const { can, siteParam, site, siteName } = useAdmin();
  const toast = useToast();
  const ws = useWorkSite();
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [upload, setUpload] = useState(false);
  const [sel, setSel] = useState<MediaAsset | null>(null);
  const dq = useDebounced(q, 300);
  useEffect(() => { setPage(1); }, [siteParam]);
  const list = useApi<MediaAsset[]>("media", { site: siteParam, q: dq, folder, type, page, pageSize: 30 });
  const rows = list.data ?? [];
  const folders: string[] = (list.meta?.folders as string[] | undefined) ?? [];
  const canUpload = can("content", "create") || can("settings", "edit") || can("colleges", "create");

  useEffect(() => { setPage(1); }, [dq, folder, type]);

  return (
    <>
      <PageHeader
        title="Media library"
        subtitle="Logos, banners, brochures and photos. Upload once, reuse anywhere on the websites."
        actions={<>{ws.picker}{canUpload && <button type="button" className="a-btn a-btn-primary" onClick={() => setUpload(true)}><Icon name="upload" size={16} />Upload file</button>}</>}
      />
      <div className="a-card p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Search by name or description" />
          <FilterSelect label="Folder" all="All folders" value={folder} onChange={setFolder} options={folders} />
          <FilterSelect label="Type" all="Pictures and PDFs" value={type} onChange={setType} options={[{ value: "image", label: "Pictures" }, { value: "pdf", label: "PDFs" }]} />
        </div>
        {list.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{list.error}</p>}
        {!list.loading && rows.length === 0 ? (
          <EmptyState title={site === "all" ? "No files yet" : `No files for ${siteName(site)} yet`} hint="Upload your first logo or banner. Pictures are shrunk and converted to fast WebP automatically." action={canUpload ? <button type="button" className="a-btn a-btn-primary" onClick={() => setUpload(true)}>Upload file</button> : undefined} />
        ) : (
          <ul className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))" }}>
            {rows.map((a) => (
              <li key={a.id}>
                <button type="button" className="flex w-full flex-col items-center gap-1.5 rounded-xl p-2 text-center hover:bg-[var(--a-surface2)]" style={{ border: "1px solid var(--a-border)" }} onClick={() => setSel(a)}>
                  <Thumb a={a} size={120} />
                  <span className="w-full truncate text-[12.5px] font-semibold">{a.title ?? "Untitled"}</span>
                  <span className="a-muted w-full truncate text-[11px]">{a.folder} · {fileSize(a.sizeBytes)}</span>
                  {!a.alt && a.kind === "image" && <Badge tone="warn">No description</Badge>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {list.meta && list.meta.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3">
            <button type="button" className="a-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span className="a-muted">Page {page} of {list.meta.totalPages}</span>
            <button type="button" className="a-btn" disabled={page >= list.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        )}
      </div>

      <Modal open={upload} onClose={() => setUpload(false)} title="Upload a file" subtitle={`Saved under ${ws.key}. You can move it to another folder later.`}>
        <FolderUpload site={ws.key} onClose={() => setUpload(false)} onDone={(a) => { toast(a.duplicate ? "That file already exists in the library." : "Uploaded"); setUpload(false); list.reload(); setSel(a); }} />
      </Modal>
      {sel && <Details asset={sel} canEdit={canUpload} onClose={() => setSel(null)} onChanged={() => { list.reload(); }} onDeleted={() => { setSel(null); list.reload(); }} />}
    </>
  );
}

function FolderUpload({ site, onDone }: { site: string; onClose: () => void; onDone: (a: MediaAsset) => void }) {
  const toast = useToast();
  const [folder, setFolder] = useState("general");
  return (
    <div className="flex flex-col gap-3">
      <div>
        <label htmlFor="up-folder" className="a-label">Folder</label>
        <select id="up-folder" className="a-select mt-1" value={folder} onChange={(e) => setFolder(e.target.value)}>
          {["general", "logos", "banners", "colleges", "institutes", "downloads", "blog", "icons"].map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
      </div>
      <UploadBox accept="any" folder={folder} site={site} onError={(m) => toast(m)} onDone={onDone} />
    </div>
  );
}

function Details({ asset, canEdit, onClose, onChanged, onDeleted }: { asset: MediaAsset; canEdit: boolean; onClose: () => void; onChanged: () => void; onDeleted: () => void }) {
  const toast = useToast();
  const [confirm, dialog] = useConfirm();
  const [f, setF] = useState({ title: asset.title ?? "", alt: asset.alt ?? "", folder: asset.folder });
  const [busy, setBusy] = useState(false);
  const info = useApi<MediaAsset & { usedIn: string[] }>(`media/${asset.id}`);
  const used = info.data?.usedIn ?? [];

  const save = async () => {
    setBusy(true);
    try { await api(`media/${asset.id}`, { method: "PATCH", body: { title: f.title || undefined, alt: f.alt || null, folder: f.folder } }); toast("Saved"); onChanged(); }
    catch (e) { toast(errMsg(e)); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!(await confirm({ title: "Delete this file?", body: <p>&ldquo;{asset.title ?? asset.key}&rdquo; will be removed from the library and the storage. This cannot be undone.</p>, confirmLabel: "Delete file", danger: true }))) return;
    setBusy(true);
    try { await api(`media/${asset.id}`, { method: "DELETE" }); toast("File deleted"); onDeleted(); }
    catch (e) { toast(errMsg(e)); } finally { setBusy(false); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(new URL(asset.url ?? "", window.location.origin).toString()); toast("Link copied"); } catch { toast("Could not copy. Select the link and copy it manually."); } };

  return (
    <Drawer open onClose={onClose} title={asset.title ?? "File"} subtitle={`${asset.mime.replace("image/", "").toUpperCase()}${asset.width ? ` · ${asset.width}x${asset.height}` : ""} · ${fileSize(asset.sizeBytes)}`}
      footer={canEdit ? <><button type="button" className="a-btn a-btn-danger" disabled={busy} onClick={() => void del()}><Icon name="trash" size={16} />Delete</button><button type="button" className="a-btn a-btn-primary" disabled={busy} onClick={() => void save()}>Save changes</button></> : undefined}>
      <div className="flex flex-col gap-4">
        {asset.kind === "image" ? (
          <div className="grid place-items-center rounded-lg p-3" style={{ background: CHECKER, border: "1px solid var(--a-border)", minHeight: 160 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset.url ?? ""} alt={asset.alt ?? ""} style={{ maxWidth: "100%", maxHeight: 280, objectFit: "contain" }} />
          </div>
        ) : <a className="a-btn" href={asset.url ?? "#"} target="_blank" rel="noopener noreferrer">Open PDF</a>}
        <div>
          <span className="a-label">Public link</span>
          <div className="mt-1 flex gap-2"><input className="a-input" readOnly value={asset.url ?? ""} aria-label="Public link" /><button type="button" className="a-btn" onClick={() => void copy()}>Copy</button></div>
        </div>
        <div><label htmlFor="m-title" className="a-label">Name</label><input id="m-title" className="a-input mt-1" disabled={!canEdit} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={200} /></div>
        <div>
          <label htmlFor="m-alt" className="a-label">Description (alt text)</label>
          <input id="m-alt" className="a-input mt-1" disabled={!canEdit} value={f.alt} onChange={(e) => setF({ ...f, alt: e.target.value })} maxLength={300} placeholder="What does this picture show?" />
          <p className="a-muted mt-1 text-[12px]">Read aloud by screen readers and used by Google Images.</p>
        </div>
        <div><label htmlFor="m-folder" className="a-label">Folder</label><input id="m-folder" className="a-input mt-1" disabled={!canEdit} value={f.folder} onChange={(e) => setF({ ...f, folder: e.target.value })} maxLength={30} /></div>
        <div>
          <span className="a-label">Where it is used</span>
          <p className="mt-1">{info.loading ? "Checking..." : used.length ? used.join(", ") : "Not used anywhere yet. Safe to delete."}</p>
          {used.length > 0 && <p className="a-muted mt-1 text-[12px]">A file in use cannot be deleted. Replace it where it is used first.</p>}
        </div>
      </div>
      {dialog}
    </Drawer>
  );
}
