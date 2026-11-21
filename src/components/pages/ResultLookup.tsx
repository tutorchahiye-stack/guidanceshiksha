"use client";
import { useState } from "react";
import { ui } from "./ui";

/** Result lookup (UI mock): roll number -> "Results to be announced" with a placeholder scorecard layout. */
export default function ResultLookup({ testName }: { testName: string }) {
  const [roll, setRoll] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roll.trim()) { setErr("Enter your roll number."); setShown(null); return; }
    setErr("");
    setShown(roll.trim());
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <form onSubmit={submit} className={`${ui.card} h-fit space-y-4`} noValidate>
        <h2 className={ui.h3}>Check result</h2>
        <div>
          <label htmlFor="rs-roll" className="text-sm font-medium text-slate-700">Roll number</label>
          <input id="rs-roll" value={roll} onChange={(e) => setRoll(e.target.value)} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </div>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button type="submit" className={`${ui.btn} w-full`}>View result</button>
      </form>
      <div className="min-w-0" aria-live="polite">
        {!shown ? (
          <div className={`${ui.card} text-sm text-slate-600`}>Enter your roll number to view your result.</div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
              <p className="font-semibold">Results to be announced</p>
              <p className="mt-1 text-sm">Roll number {shown}: the result for the {testName} has not been published yet. Please check back after the result date is announced.</p>
            </div>
            <div className={`${ui.card} opacity-70`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Scorecard layout (sample)</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[20rem] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600"><tr><th scope="col" className="px-3 py-2">Section</th><th scope="col" className="px-3 py-2">Marks</th></tr></thead>
                  <tbody className="divide-y divide-slate-200">
                    {["Section 1", "Section 2", "Section 3", "Total", "Rank", "Scholarship band"].map((r) => <tr key={r}><th scope="row" className="px-3 py-2 font-medium">{r}</th><td className="px-3 py-2 text-slate-500">--</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
