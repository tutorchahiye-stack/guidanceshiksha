"use client";
import { useRef, useState, type DragEvent } from "react";
import { api, errMsg } from "../api";
import { Icon } from "../ui";

export type MediaAsset = {
  id: string; siteId: string | null; key: string; url: string | null; thumbUrl: string | null; mime: string; sizeBytes: number | null; width: number | null; height: number | null;
  alt: string | null; title: string | null; folder: string; createdAt: string; kind: "image" | "pdf"; duplicate?: boolean;
};

export const CHECKER = "repeating-conic-gradient(#e5e7eb 0% 25%, #ffffff 0% 50%) 50% / 16px 16px";
export const fileSize = (n?: number | null) => (!n ? "" : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const ACCEPT_ATTR: Record<"image" | "pdf" | "any", string> = {
  image: "image/png,image/jpeg,image/webp,image/svg+xml",
  pdf: "application/pdf",
  any: "image/png,image/jpeg,image/webp,image/svg+xml,application/pdf",
};

/** Thumbnail tile (image preview, or a PDF badge). */
export function Thumb({ a, size = 96 }: { a: Pick<MediaAsset, "thumbUrl" | "url" | "kind" | "alt" | "title">; size?: number }) {
  if (a.kind === "pdf") {
    return <div className="grid place-items-center rounded-md text-[11px] font-bold" style={{ width: size, height: size, background: "var(--a-bad-bg)", color: "var(--a-bad)" }}>PDF</div>;
  }
  return (
    <div className="overflow-hidden rounded-md" style={{ width: size, height: size, background: CHECKER, border: "1px solid var(--a-border)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a.thumbUrl ?? a.url ?? ""} alt={a.alt ?? a.title ?? ""} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </div>
  );
}

/** Upload box: click or drop a file; calls onDone with the stored asset. Shows friendly errors from the server. */
export function UploadBox({ folder, site, accept = "image", onDone, onError, compact }: {
  folder?: string; site?: string; accept?: "image" | "pdf" | "any"; onDone: (a: MediaAsset) => void; onError: (m: string) => void; compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [alt, setAlt] = useState("");

  const send = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { onError("This file is larger than 5 MB. Please shrink or compress it and try again."); return; }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", f);
      form.set("folder", folder ?? "general");
      if (alt.trim()) form.set("alt", alt.trim());
      const r = await api<MediaAsset>("media", { form, query: { site } });
      setAlt("");
      onDone(r.data);
    } catch (e) { onError(errMsg(e)); } finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); void send(e.dataTransfer.files?.[0]); };

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
        className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-center"
        style={{ borderColor: over ? "var(--a-accent)" : "var(--a-border)", background: over ? "var(--a-accent-soft)" : "var(--a-surface2)", minHeight: compact ? 120 : 170 }}
      >
        <Icon name="upload" size={26} />
        <p className="font-semibold">{busy ? "Uploading and optimising..." : "Drop a file here, or"}</p>
        <button type="button" className="a-btn a-btn-primary" disabled={busy} onClick={() => input.current?.click()}>Choose from this device</button>
        <p className="a-muted text-[12px]">{accept === "pdf" ? "PDF" : accept === "any" ? "PNG, JPG, WebP, SVG or PDF" : "PNG, JPG, WebP or SVG"} up to 5 MB. Photos are made web-ready automatically.</p>
        <input ref={input} type="file" accept={ACCEPT_ATTR[accept]} className="a-sr" tabIndex={-1} onChange={(e) => void send(e.target.files?.[0])} aria-label="Choose a file to upload" />
      </div>
      <div>
        <label htmlFor="media-alt" className="a-label">Short description (alt text) - helps Google and screen readers</label>
        <input id="media-alt" className="a-input mt-1" placeholder="e.g. Guidance Shiksha logo" maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} />
      </div>
    </div>
  );
}
