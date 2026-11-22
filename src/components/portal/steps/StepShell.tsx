"use client";

import { createContext, useContext, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { CardHead, FormError, onFormSubmit } from "../fields";
import { FLOW } from "../flow";
import type { IconName } from "../Icon";
import { go } from "../router";
import type { Application, FormValues } from "../types";

export type StepProps = {
  n: number;
  total: number;
  app: Application;
  /** Persist the step's data on the server and move to the next step / preview. Resolves to an error message when saving fails. */
  save: (patch: Record<string, unknown>) => Promise<string | void>;
};

/** Lets the "Save & continue later" button tell the step flow to go to the dashboard instead of the next step. */
export const StepFlowContext = createContext<{ later: MutableRefObject<boolean> } | null>(null);

/** Card with a step-by-step progress indicator, header, Back / Save / Save-for-later buttons and the validation message of one application step. */
export function StepShell({ n, total, icon, title, onSubmit, children }: {
  n: number; total: number; icon: IconName; title: string;
  /** Return an error message (or a promise of one) to block saving. */
  onSubmit: (d: FormValues) => string | void | Promise<string | void>;
  children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [leaveAnyway, setLeaveAnyway] = useState(false);
  const flow = useContext(StepFlowContext);
  const formRef = useRef<HTMLFormElement>(null);
  const submit = onFormSubmit(async (d) => {
    setBusy(true);
    try { const msg = (await onSubmit(d)) || ""; setError(msg); if (msg && flow) flow.later.current = false; } finally { setBusy(false); }
  });
  const later = () => {
    const f = formRef.current;
    if (!f || !flow) return;
    if (leaveAnyway) { go("dashboard"); return; }
    if (!f.checkValidity()) { f.reportValidity(); setError("This step is not complete yet, so it was not saved. Your earlier steps are saved. Tap again to leave without saving this step."); setLeaveAnyway(true); return; }
    flow.later.current = true;
    f.requestSubmit();
  };
  const pct = Math.round((n / total) * 100);
  return (
    <div className="card pt-card pt-wide">
      <div className="pt-bar" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <ol className="cs-steps" aria-label="Registration steps">
        <li className="done"><span>&#10003;</span><b>Account</b></li>
        {FLOW.map((f, i) => (
          <li key={f.key} className={i + 1 < n ? "done" : i + 1 === n ? "now" : ""} aria-current={i + 1 === n ? "step" : undefined}><span>{i + 1 < n ? "✓" : i + 1}</span><b>{f.short}</b></li>
        ))}
        <li><span>{total + 1}</span><b>Preview &amp; Pay</b></li>
      </ol>
      <CardHead icon={icon} title={title} extra={<em>Step {n} of {total}</em>} />
      <form className="enq nolead" onSubmit={submit} ref={formRef} onChange={() => { if (leaveAnyway) { setLeaveAnyway(false); setError(""); } }}>
        {children}
        <div className="sbar full">
          {n > 1 ? <button type="button" className="btn ghost" onClick={() => go("apply/" + (n - 1))}>Back</button> : <span />}
          <button className="btn ghost cs-later" type="button" disabled={busy} onClick={later}>{leaveAnyway ? "Leave without saving" : "Save & continue later"}</button>
          <button className="btn" type="submit" disabled={busy} onClick={() => { if (flow) flow.later.current = false; }}>{busy ? "Saving…" : n < total ? "Save & Continue" : "Save & Preview"}</button>
        </div>
        <FormError text={error} />
      </form>
    </div>
  );
}
