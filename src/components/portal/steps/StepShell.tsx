"use client";

import { useState, type ReactNode } from "react";
import { CardHead, FormError, onFormSubmit } from "../fields";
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

/** Card with progress bar, header, Back / Save buttons and the validation message of one application step. */
export function StepShell({ n, total, icon, title, onSubmit, children }: {
  n: number; total: number; icon: IconName; title: string;
  /** Return an error message (or a promise of one) to block saving. */
  onSubmit: (d: FormValues) => string | void | Promise<string | void>;
  children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = onFormSubmit(async (d) => {
    setBusy(true);
    try { setError((await onSubmit(d)) || ""); } finally { setBusy(false); }
  });
  return (
    <div className="card pt-card pt-wide">
      <div className="pt-bar" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((n / total) * 100)}>
        <i style={{ width: `${Math.round((n / total) * 100)}%` }} />
      </div>
      <CardHead icon={icon} title={title} extra={<em>{n} / {total}</em>} />
      <form className="enq nolead" onSubmit={submit}>
        {children}
        <div className="sbar full">
          {n > 1 ? <button type="button" className="btn ghost" onClick={() => go("apply/" + (n - 1))}>Back</button> : <span />}
          <button className="btn" type="submit" disabled={busy}>{busy ? "Saving…" : n < total ? "Save & Continue" : "Save & Preview"}</button>
        </div>
        <FormError text={error} />
      </form>
    </div>
  );
}
