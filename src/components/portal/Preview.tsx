"use client";

import { useRef, useState } from "react";
import { AppForm } from "./AppForm";
import { usePortal } from "./context";
import { FormError } from "./fields";
import { Icon } from "./Icon";
import { go, Redirect } from "./router";

/** Review screen: every section and the final declaration must be ticked before payment. Proceeding validates + submits on the server. */
export function Preview() {
  const { store } = usePortal();
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const u = store.me();
  if (!u) return <Redirect to="login" />;
  if (u.app.paid) return <Redirect to="dashboard" />;

  const sync = () => {
    const boxes = root.current?.querySelectorAll<HTMLInputElement>(".sec-ck, #pt-fin") ?? [];
    setReady(boxes.length > 0 && [...boxes].every((c) => c.checked));
  };

  const proceed = async () => {
    setBusy(true); setError("");
    try { await store.submit(); go("payment"); } catch (e) { setError(e instanceof Error ? e.message : "Could not submit the application."); setBusy(false); }
  };

  return (
    <div className="card pt-card pt-wide" ref={root} onChange={sync}>
      <div className="pt-note-h"><Icon name="filecheck" /> Please review your application. Tick each section to confirm.</div>
      <div className="af-w"><AppForm user={u} edit /></div>
      <div className="pt-final">
        <label className="tc2"><input type="checkbox" id="pt-fin" /><span>I declare that all the information given above is true and correct to the best of my knowledge.</span></label>
        <div className="pt-act">
          <a className="btn ghost" href="#/apply/1">Edit Details</a>
          <button type="button" className="btn pulse" disabled={!ready || busy} onClick={proceed}>{busy ? "Submitting…" : <>Proceed to Payment <Icon name="arrow" /></>}</button>
        </div>
        <FormError text={error} />
      </div>
    </div>
  );
}
