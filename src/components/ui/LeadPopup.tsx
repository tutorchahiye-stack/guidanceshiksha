"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { EnquiryForm } from "./EnquiryForm";

const KEY = "lead-popup-shown";
const DELAY = 25000;

/**
 * Lead-capture popup: opens once per session after ~25s, or on exit intent (desktop pointer leaving the top edge).
 * Never opens while another dialog is open. Submissions go to POST /api/public/leads via EnquiryForm.
 */
export function LeadPopup({ siteKey, courses, title = "Get free admission counselling", subtitle = "Leave your details and our counsellor will call you." }: { siteKey: string; courses: string[]; title?: string; subtitle?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let shown = false;
    try { shown = sessionStorage.getItem(KEY) === "1"; } catch { /* ignore */ }
    if (shown) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      if (document.querySelector("dialog[open]")) return; // do not interrupt another dialog
      try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
      cleanup();
      setOpen(true);
    };
    const onLeave = (e: MouseEvent) => { if (e.clientY <= 0 && !e.relatedTarget) show(); };
    const cleanup = () => { clearTimeout(timer); document.removeEventListener("mouseout", onLeave); };
    timer = setTimeout(show, DELAY);
    if (window.matchMedia("(hover:hover) and (pointer:fine)").matches) document.addEventListener("mouseout", onLeave);
    return cleanup;
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="modal" aria-labelledby="lead-title" onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && setOpen(false)}>
      <div className="card">
        <button type="button" className="x" aria-label="Close" onClick={() => setOpen(false)}><Icon n="x" /></button>
        <div className="fh">
          <span className="ib"><Icon n="chat" /></span>
          <div><h2 id="lead-title" style={{ fontSize: 18 }}>{title}</h2><small>{subtitle}</small></div>
        </div>
        {open && <EnquiryForm siteKey={siteKey} courses={courses} source="Lead Popup" submitLabel="Request Callback" />}
      </div>
    </dialog>
  );
}
