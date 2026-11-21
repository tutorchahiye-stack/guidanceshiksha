"use client";

import { DOCS } from "./constants";
import { usePortal } from "./context";
import { Badge } from "./fields";
import { Icon } from "./Icon";

/** The "documents you will need" checklist. */
export function DocList() {
  return (
    <ul className="rd">
      {DOCS.map((d) => (
        <li key={d.key}>
          <Icon name={d.level === "r" ? "check" : "file"} />
          <span><b>{d.label}</b>{d.note && <small>{d.note}</small>}</span>
          <Badge level={d.level} />
        </li>
      ))}
    </ul>
  );
}

export function DocsModalContent({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="fh">
        <span className="ib"><Icon name="filecheck" /></span>
        <div><h3 style={{ fontSize: 18 }}>Required Documents</h3><small>Keep these ready before you apply</small></div>
      </div>
      <DocList />
      <a className="btn full" href="#/instructions" onClick={onClose} style={{ marginTop: 12 }}>Start Registration</a>
    </>
  );
}

/** Blue strip on the sign-in page that opens the documents list. */
export function DocStrip() {
  const { openModal, closeModal } = usePortal();
  return (
    <div className="strip s-blue pt-strip">
      <span className="ib"><Icon name="filecheck" /></span>
      <div><b>Required Documents</b><span>Know which documents you need before you apply.</span></div>
      <button className="btn yel" type="button" onClick={() => openModal(<DocsModalContent onClose={closeModal} />)}>View List</button>
    </div>
  );
}
