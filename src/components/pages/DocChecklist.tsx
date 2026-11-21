"use client";
import { useState } from "react";
import { ui } from "./ui";

type Mode = "passed" | "appearing";

/** Documents checklist: always-needed documents plus a toggle for 12th passed / appearing. Ticks stay on this device only. */
export default function DocChecklist({ always, passed, appearing }: { always: string[]; passed: string[]; appearing: string[] }) {
  const [mode, setMode] = useState<Mode>("appearing");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const list = mode === "passed" ? passed : appearing;
  const total = always.length + list.length;
  const count = [...always, ...list].filter((t) => done[t]).length;

  const row = (t: string) => (
    <li key={t}>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-slate-50">
        <input type="checkbox" checked={!!done[t]} onChange={(e) => setDone((d) => ({ ...d, [t]: e.target.checked }))} className="mt-1 h-4 w-4 shrink-0 accent-[var(--navy,#0B2559)]" />
        <span className={`min-w-0 text-[15px] [overflow-wrap:anywhere] ${done[t] ? "text-slate-400 line-through" : "text-slate-700"}`}>{t}</span>
      </label>
    </li>
  );

  return (
    <div className={ui.card}>
      <div role="radiogroup" aria-label="Class 12 status" className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        {([["appearing", "Class 12 appearing"], ["passed", "Class 12 passed"]] as [Mode, string][]).map(([m, l]) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`min-h-11 rounded-lg px-2 text-sm font-semibold transition ${mode === m ? "bg-white text-[var(--navy,#0B2559)] shadow" : "text-slate-600"}`}>{l}</button>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-600" aria-live="polite">{count} of {total} ready</p>
      <h3 className="mt-3 text-base font-semibold text-[var(--navy,#0B2559)]">{mode === "passed" ? "If you have passed Class 12" : "If you are appearing in Class 12"}</h3>
      <ul className="mt-1">{list.map(row)}</ul>
      <h3 className="mt-4 text-base font-semibold text-[var(--navy,#0B2559)]">Needed by everyone</h3>
      <ul className="mt-1">{always.map(row)}</ul>
      <button type="button" onClick={() => window.print()} className={`${ui.btnAlt} mt-4 print:hidden`}>Print checklist</button>
    </div>
  );
}
