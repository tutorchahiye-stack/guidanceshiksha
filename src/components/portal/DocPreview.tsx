"use client";

import { useMemo } from "react";
import { DOCS } from "./constants";
import { usePortal } from "./context";
import { Icon } from "./Icon";
import type { Docs } from "./types";

function DocPreviewContent({ docs, docKey }: { docs: Docs; docKey: string }) {
  const { files } = usePortal();
  const d = docs[docKey];
  const f = files.current[docKey];
  const label = DOCS.find((x) => x.key === docKey)?.label ?? docKey;
  // Object URL of the file chosen in this browser session (not persisted).
  const url = useMemo(() => (f ? URL.createObjectURL(f) : ""), [f]);

  let body;
  if (f) body = f.type === "application/pdf" ? <iframe src={url} className="pv" title={label} /> : <img src={url} className="pv" alt={label} />;
  else if (d?.url) body = d.mime === "application/pdf" || /\.pdf$/i.test(d.name) ? <iframe src={d.url} className="pv" title={label} /> : <img src={d.url} className="pv" alt={label} />;
  else body = <p className="caution">Preview is not available for this file.</p>;

  return (
    <>
      <div className="fh"><span className="ib"><Icon name="eye" /></span><div><h3 style={{ fontSize: 18 }}>{label}</h3><small>{d?.name}</small></div></div>
      {body}
    </>
  );
}

/** Returns a function that opens the document preview modal. */
export function useDocPreview() {
  const { openModal } = usePortal();
  return (docs: Docs, key: string) => openModal(<DocPreviewContent docs={docs} docKey={key} />);
}
