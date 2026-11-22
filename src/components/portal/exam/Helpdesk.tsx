"use client";
import { useState } from "react";
import { ui } from "@/components/pages/ui";

const CATS = ["Login / registration", "Payment", "Admit card", "Exam day issue", "Answer key objection", "Result / score", "Other"];

/** Ticket-style grievance form (UI mock only: nothing is sent). */
export function Helpdesk() {
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    if (!String(d.get("name") ?? "").trim() || !String(d.get("msg") ?? "").trim()) { setErr("Enter your name and describe the issue."); return; }
    setErr(""); setDone(true);
  };
  const f = "mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm";
  if (done) return <div className={`${ui.card} space-y-2`} role="status"><h2 className={ui.h3}>Ticket captured (demo)</h2><p className="text-sm text-slate-600">This is a preview of the helpdesk. Nothing was sent. For urgent help, use the Contact page.</p><button type="button" onClick={() => setDone(false)} className={ui.btnAlt}>Raise another</button></div>;
  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className={`${ui.card} grid gap-4 sm:grid-cols-2`}>
        <div><label htmlFor="hd-name" className="text-sm font-medium">Name</label><input id="hd-name" name="name" className={f} /></div>
        <div><label htmlFor="hd-app" className="text-sm font-medium">Application / roll number</label><input id="hd-app" name="app" className={f} /></div>
        <div><label htmlFor="hd-cat" className="text-sm font-medium">Category</label><select id="hd-cat" name="cat" className={f}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="hd-pri" className="text-sm font-medium">Priority</label><select id="hd-pri" name="pri" className={f}><option>Normal</option><option>Urgent</option></select></div>
        <div className="sm:col-span-2"><label htmlFor="hd-msg" className="text-sm font-medium">Describe the issue</label><textarea id="hd-msg" name="msg" rows={5} className={`${f} py-2`} /></div>
        {err && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{err}</p>}
        <button type="submit" className={`${ui.btn} sm:col-span-2 sm:w-fit`}>Submit ticket</button>
      </div>
      <aside className={`${ui.card} h-fit space-y-2 text-sm text-slate-600`}>
        <h2 className={ui.h3}>Ticket status</h2>
        <p>Open &rarr; In review &rarr; Resolved</p>
        <p>Response time: To be announced.</p>
      </aside>
    </form>
  );
}
