"use client";

import { useRef, useState } from "react";
import { DOC_TYPE, type DocDef } from "../constants";
import { usePortal } from "../context";
import { useDocPreview } from "../DocPreview";
import { Badge } from "../fields";
import { Icon } from "../Icon";
import { val, type Docs } from "../types";
import { docsFor } from "../utils";
import { StepShell, type StepProps } from "./StepShell";

const MAX_BYTES = 2097152; // 2 MB
const STATUS_TEXT: Record<string, string> = { verified: "Verified by admin", rejected: "Rejected by admin", pending: "Uploaded - verification pending" };

function UploadRow({ def, docs, setDocs }: { def: DocDef; docs: Docs; setDocs: (fn: (d: Docs) => Docs) => void }) {
  const { files, toast, store } = usePortal();
  const preview = useDocPreview();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const d = docs[def.key];

  /** The file is validated (size, type, magic bytes, photo/signature specs) and stored on the server immediately. */
  const onPick = async () => {
    const f = input.current?.files?.[0];
    if (!f) return;
    const reset = () => { if (input.current) input.current.value = ""; };
    if (f.size > MAX_BYTES) { reset(); toast("File is larger than 2 MB."); return; }
    setBusy(true);
    try {
      const fresh = await store.uploadDoc(DOC_TYPE[def.key], f);
      files.current[def.key] = f; // local copy for an instant preview in this session
      setDocs((all) => ({ ...all, [def.key]: { ...fresh, ok: false } }));
    } catch (e) { toast(e instanceof Error ? e.message : "Upload failed."); }
    reset(); setBusy(false);
  };
  const remove = async () => {
    setBusy(true);
    try {
      await store.removeDoc(DOC_TYPE[def.key]);
      setDocs((all) => { const next = { ...all }; delete next[def.key]; return next; });
      delete files.current[def.key];
    } catch (e) { toast(e instanceof Error ? e.message : "Could not remove the file."); }
    if (input.current) input.current.value = "";
    setBusy(false);
  };

  return (
    <div className="full pt-up">
      <div className="up-h"><b>{def.label}</b> <Badge level={def.level} />{def.level === "n" ? <small>Not required now - you can upload it later after results.</small> : def.note && <small>{def.note}</small>}</div>
      <div className="up-b">
        <label className="btn ghost pt-sm up-pick">
          <Icon name="upload" /> {busy ? "Please wait…" : d ? "Replace File" : "Choose File"}
          <input ref={input} type="file" hidden disabled={busy} accept={def.key === "photo" || def.key === "sign" ? ".jpg,.jpeg,.png" : ".pdf,.jpg,.jpeg,.png"} onChange={onPick} aria-label={`Choose file for ${def.label}`} />
        </label>
        <span className="up-n">{d ? d.name : "No file chosen"}</span>
        <button type="button" className="btn ghost pt-sm" hidden={!d} onClick={() => preview(docs, def.key)}><Icon name="eye" /> Preview</button>
        <button type="button" className="up-x" aria-label={`Remove ${def.label}`} hidden={!d} disabled={busy} onClick={remove}><Icon name="x" /></button>
      </div>
      {d?.status && d.status !== "pending" && <p className="pt-note pt-help">{STATUS_TEXT[d.status]}{d.remarks ? `: ${d.remarks}` : ""}</p>}
      <label className="tc2 up-ck" hidden={!d}>
        <input type="checkbox" checked={!!d?.ok} onChange={(e) => setDocs((all) => (all[def.key] ? { ...all, [def.key]: { ...all[def.key], ok: e.target.checked } } : all))} />
        <span>I have checked this document (preview) and it is correct.</span>
      </label>
    </div>
  );
}

/** Step 4 – document uploads (PDF/JPG/PNG up to 2 MB). Required documents must be uploaded and ticked as checked. */
export function DocumentsStep({ n, total, app, save }: StepProps) {
  const [docs, setDocs] = useState<Docs>(app.docs ?? {});

  return (
    <StepShell n={n} total={total} icon="filecheck" title="Upload Documents" onSubmit={() => {
      const list = docsFor(app);
      const need = list.filter((d) => (d.level === "r" || (d.level === "c" && val(app, "cat") !== "General")) && !docs[d.key]);
      if (need.length) return "Please upload: " + need.map((x) => x.label).join(", ");
      const unchecked = list.filter((d) => docs[d.key] && !docs[d.key].ok);
      if (unchecked.length) return "Please preview and tick the check box for: " + unchecked.map((x) => x.label).join(", ");
      return save({ docsOk: Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, !!v.ok])) });
    }}>
      <p className="full pt-note">PDF, JPG or PNG, max 2 MB each (photograph and signature: JPG or PNG image). <Badge level="r" /> <Badge level="c" /> <Badge level="o" /> <Badge level="n" /></p>
      {docsFor(app).map((def) => <UploadRow key={def.key} def={def} docs={docs} setDocs={setDocs} />)}
    </StepShell>
  );
}
