"use client";
import { useState } from "react";
import { ui } from "./ui";

type Found = { name: string; appNo: string; dob: string; sample: boolean };

function lookup(siteKey: string, appNo: string, dob: string): Found {
  try {
    const users = JSON.parse(localStorage.getItem(`${siteKey}_users`) ?? "{}") as Record<string, { name?: string; dob?: string; app?: { appNo?: string } }>;
    const u = Object.values(users).find((x) => x?.app?.appNo?.toLowerCase() === appNo.toLowerCase() && x.dob === dob);
    if (u) return { name: u.name ?? "Candidate", appNo, dob, sample: false };
  } catch { /* ignore */ }
  return { name: "Sample Candidate", appNo, dob, sample: true };
}

/** Admit card lookup (UI mock): application number + date of birth -> printable card. */
export default function AdmitCard({ siteKey, siteName, testName }: { siteKey: string; siteName: string; testName: string }) {
  const [appNo, setAppNo] = useState("");
  const [dob, setDob] = useState("");
  const [card, setCard] = useState<Found | null>(null);
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appNo.trim() || !dob) { setErr("Enter your application number and date of birth."); setCard(null); return; }
    setErr("");
    setCard(lookup(siteKey, appNo.trim(), dob));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <style>{`@media print{body *{visibility:hidden}#admit-print,#admit-print *{visibility:visible}#admit-print{position:absolute;left:0;top:0;width:100%;border:0}}`}</style>
      <form onSubmit={submit} className={`${ui.card} h-fit space-y-4 print:hidden`} noValidate>
        <h2 className={ui.h3}>Download admit card</h2>
        <div>
          <label htmlFor="ac-no" className="text-sm font-medium text-slate-700">Application number</label>
          <input id="ac-no" value={appNo} onChange={(e) => setAppNo(e.target.value)} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="ac-dob" className="text-sm font-medium text-slate-700">Date of birth</label>
          <input id="ac-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </div>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button type="submit" className={`${ui.btn} w-full`}>Get admit card</button>
        <p className="text-xs text-slate-500">Demo only. The real admit card will be available after registration, once dates are announced.</p>
      </form>

      <div className="min-w-0">
        {!card ? (
          <div className={`${ui.card} text-sm text-slate-600`}>Your admit card preview will appear here.</div>
        ) : (
          <>
            {card.sample && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 print:hidden">No saved application matched, so a sample card is shown.</p>}
            <div id="admit-print" className={`${ui.card} !p-0 overflow-hidden`}>
              <div className="bg-[var(--navy,#0B2559)] px-5 py-4 text-white">
                <p className="text-xs uppercase tracking-wide text-slate-300">{siteName}</p>
                <h3 className="!text-white text-lg font-semibold">Admit Card - {testName}</h3>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-[1fr_7rem]">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {[["Candidate name", card.name], ["Application number", card.appNo], ["Date of birth", card.dob], ["Roll number", "To be announced"], ["Test date and time", "To be announced"], ["Test centre / mode", "To be announced"]].map(([k, v]) => (
                    <div key={k} className="min-w-0"><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{v}</dd></div>
                  ))}
                </dl>
                <div className="flex h-28 w-24 items-center justify-center rounded border border-dashed border-slate-400 text-center text-xs text-slate-500">Photo</div>
              </div>
              <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">Sample layout. Carry a printout and a photo ID on the test day. Instructions will be published with the real admit card.</p>
            </div>
            <button type="button" onClick={() => window.print()} className={`${ui.btnAlt} mt-4 print:hidden`}>Print admit card</button>
          </>
        )}
      </div>
    </div>
  );
}
