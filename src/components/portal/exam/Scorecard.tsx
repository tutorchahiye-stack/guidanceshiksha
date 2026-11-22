"use client";
import { useState } from "react";
import { ui } from "@/components/pages/ui";

/** Printable result + scholarship score card (UI mock): roll number + DOB -> card with header/footer. */
export function Scorecard({ siteName, testName }: { siteName: string; testName: string }) {
  const [roll, setRoll] = useState("");
  const [dob, setDob] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roll.trim() || !dob) { setErr("Enter roll number and date of birth."); setShown(null); return; }
    setErr(""); setShown(roll.trim());
  };
  const rows = [["Section 1", "--"], ["Section 2", "--"], ["Section 3", "--"], ["Total score", "--"], ["Rank", "--"], ["Scholarship band", "To be announced"]];
  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <form onSubmit={submit} className={`${ui.card} h-fit space-y-4 pu-noprint`} noValidate>
        <h2 className={ui.h3}>View score card</h2>
        <div><label htmlFor="sc-roll" className="text-sm font-medium text-slate-700">Roll number</label>
          <input id="sc-roll" value={roll} onChange={(e) => setRoll(e.target.value)} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" /></div>
        <div><label htmlFor="sc-dob" className="text-sm font-medium text-slate-700">Date of birth</label>
          <input id="sc-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" /></div>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button type="submit" className={`${ui.btn} w-full`}>View score card</button>
      </form>
      <div className="min-w-0" aria-live="polite">
        {!shown ? <div className={`${ui.card} text-sm text-slate-600`}>Your score card will appear here once results are announced.</div> : (
          <>
            <div className="pu-print overflow-hidden rounded-xl border border-slate-300 bg-white">
              <div className="bg-[var(--navy,#0B2559)] px-5 py-4 text-white"><p className="text-xs uppercase tracking-wide text-slate-300">{siteName}</p><h3 className="text-lg font-semibold !text-white">Score Card - {testName}</h3></div>
              <div className="p-5">
                <p className="mb-3 text-sm text-slate-600">Roll number: <b>{shown}</b> | Result: <b>To be announced</b></p>
                <table className="w-full text-left text-sm"><tbody className="divide-y divide-slate-200">
                  {rows.map(([k, v]) => <tr key={k}><th scope="row" className="py-2 pr-3 font-medium">{k}</th><td className="py-2 text-slate-600">{v}</td></tr>)}
                </tbody></table>
              </div>
              <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">Sample layout. Scholarships are merit based and decided by participating institutes.</p>
            </div>
            <button type="button" onClick={() => window.print()} className={`${ui.btnAlt} mt-4 pu-noprint`}>Print score card</button>
          </>
        )}
      </div>
    </div>
  );
}
