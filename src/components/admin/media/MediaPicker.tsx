"use client";
/**
 * MediaPicker: a reusable "choose or upload a picture/PDF" field for any admin form.
 *
 *   <MediaPicker value={form.logoUrl} onChange={(asset) => setForm({ ...form, logoKey: asset?.key ?? null, logoUrl: asset?.url ?? null, logoMediaId: asset?.id ?? null })}
 *                accept="image" folder="logos" site="guidance" label="Logo" />
 *
 * `value` is the CURRENT file's public URL (only used for the preview; pass null/"" when empty). `onChange` receives the chosen MediaAsset
 * ({ id, key, url, thumbUrl, alt, width, height, mime, ... }) or null when the user clicks Remove: store whichever you need (`key` is what site_settings
 * columns such as logo_light_key keep, `id` is for *_media_id columns, `url` for display). `accept` = "image" (default) | "pdf" | "any"; `folder` is the
 * library folder new uploads go to (logos, banners, colleges, downloads, ...); `site` files the upload under that site key (omit = shared).
 * The modal has two tabs: "Upload new" (drag and drop, auto-optimised to WebP, SVG sanitised) and "Choose existing" (search + folder filter).
 * Optional: `preview="light" | "dark"` sets the preview background (use "dark" for white logos), `help` adds a one-line hint under the label.
 */
import { useCallback, useState } from "react";
import { useApi, useDebounced } from "../api";
import { Icon, Modal, Tabs, useToast, EmptyState } from "../ui";
import { CHECKER, Thumb, UploadBox, fileSize, type MediaAsset } from "./media-shared";

export type { MediaAsset } from "./media-shared";

type Props = {
  value: string | null | undefined;
  onChange: (asset: MediaAsset | null) => void;
  accept?: "image" | "pdf" | "any";
  folder?: string;
  site?: string;
  label?: string;
  help?: string;
  preview?: "light" | "dark";
  disabled?: boolean;
  /** Preview box height in px (default 110). */
  height?: number;
};

export function MediaPicker({ value, onChange, accept = "image", folder, site, label, help, preview = "light", disabled, height = 110 }: Props) {
  const [open, setOpen] = useState(false);
  const isPdf = !!value && /\.pdf(\?|$)/i.test(value);
  const bg = preview === "dark" ? "#0f172a" : CHECKER;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {label && <span className="a-label">{label}</span>}
      {help && <span className="a-muted text-[12px]">{help}</span>}
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid flex-none place-items-center overflow-hidden rounded-lg" style={{ background: value && !isPdf ? bg : "var(--a-surface2)", border: "1px solid var(--a-border)", width: Math.round(height * 1.6), height }}>
          {value ? (isPdf ? <span className="font-bold" style={{ color: "var(--a-bad)" }}>PDF</span> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={value} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />) : <span className="a-muted text-[12px]">No file</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="a-btn" disabled={disabled} onClick={() => setOpen(true)}><Icon name="upload" size={16} />{value ? "Change" : "Choose / upload"}</button>
          {value && <button type="button" className="a-btn a-btn-ghost a-btn-danger" disabled={disabled} onClick={() => onChange(null)}>Remove</button>}
        </div>
      </div>
      {open && <PickerModal accept={accept} folder={folder} site={site} onClose={() => setOpen(false)} onPick={(a) => { onChange(a); setOpen(false); }} />}
    </div>
  );
}

function PickerModal({ accept, folder, site, onClose, onPick }: { accept: "image" | "pdf" | "any"; folder?: string; site?: string; onClose: () => void; onPick: (a: MediaAsset) => void }) {
  const toast = useToast();
  const [tab, setTab] = useState<"upload" | "library">("upload");
  const [q, setQ] = useState("");
  const [fld, setFld] = useState("");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);
  const list = useApi<MediaAsset[]>("media", { q: dq, folder: fld, type: accept === "any" ? undefined : accept, page, pageSize: 24 });
  const [acc, setAcc] = useState<MediaAsset[]>([]);
  const pageRows = list.data ?? [];
  const shown = page === 1 ? pageRows : list.loading ? acc : [...acc, ...pageRows];
  const folders: string[] = (list.meta?.folders as string[] | undefined) ?? [];
  const reset = useCallback(() => { setPage(1); setAcc([]); }, []);
  const total = list.meta?.total ?? 0;

  return (
    <Modal open onClose={onClose} title={accept === "pdf" ? "Choose or upload a PDF" : "Choose or upload a picture"} subtitle="Files are stored once and can be reused anywhere on the site.">
      <Tabs label="Source" value={tab} onChange={(t) => { setTab(t); if (t === "library") list.reload(); }} tabs={[{ key: "upload", label: "Upload new" }, { key: "library", label: "Choose existing" }]} />
      <div className="mt-4">
        {tab === "upload" ? (
          <UploadBox accept={accept} folder={folder} site={site} onError={(m) => toast(m)} onDone={(a) => { toast(a.duplicate ? "That file was already in the library: using it." : "Uploaded"); onPick(a); }} />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <input className="a-input" style={{ flex: "1 1 180px" }} type="search" placeholder="Search by name or description" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} aria-label="Search files" />
              <select className="a-select" style={{ width: "auto" }} value={fld} onChange={(e) => { setFld(e.target.value); reset(); }} aria-label="Folder">
                <option value="">All folders</option>
                {folders.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            {list.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{list.error}</p>}
            {!list.loading && shown.length === 0 ? (
              <EmptyState title="Nothing here yet" hint="Upload a file in the first tab and it will show up here." />
            ) : (
              <ul className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))" }}>
                {shown.map((a) => (
                  <li key={a.id}>
                    <button type="button" className="flex w-full flex-col items-center gap-1 rounded-lg p-1.5 text-center hover:bg-[var(--a-surface2)]" style={{ border: "1px solid var(--a-border)" }} onClick={() => onPick(a)} title={a.title ?? a.key}>
                      <Thumb a={a} size={92} />
                      <span className="w-full truncate text-[11.5px] font-medium">{a.title ?? "Untitled"}</span>
                      <span className="a-muted text-[10.5px]">{a.width && a.height ? `${a.width}x${a.height} · ` : ""}{fileSize(a.sizeBytes)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {shown.length < total && (
              <button type="button" className="a-btn self-center" disabled={list.loading} onClick={() => { setAcc(shown); setPage((p) => p + 1); }}>{list.loading ? "Loading..." : `Load more (${total - shown.length} left)`}</button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
