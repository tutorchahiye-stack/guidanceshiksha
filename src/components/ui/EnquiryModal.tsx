"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { EnquiryForm } from "./EnquiryForm";
import { TrackClicks } from "./TrackClicks";
import { LeadDraftGlobal } from "./LeadDraftGlobal";

/**
 * Global enquiry dialog. Any element with the `data-enq` attribute opens it
 * (optionally `data-enq="College name"` pre-fills the context line).
 */
export function EnquiryModal({ siteKey, courses, title = "Enquire Now", subtitle = "We will call you back" }: { siteKey: string; courses: string[]; title?: string; subtitle?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [ctx, setCtx] = useState<string>("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = (e.target as Element | null)?.closest?.("[data-enq]");
      if (!t) return;
      e.preventDefault();
      setCtx(t.getAttribute("data-enq") || "");
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
    <TrackClicks />
    <LeadDraftGlobal />
    <dialog ref={ref} className="modal" aria-labelledby="enq-title" onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && setOpen(false)}>
      <div className="card">
        <button type="button" className="x" aria-label="Close" onClick={() => setOpen(false)}><Icon n="x" /></button>
        <div className="fh">
          <span className="ib"><Icon n="file" /></span>
          <div><h2 id="enq-title" style={{ fontSize: 18 }}>{title}</h2><small>{subtitle}</small></div>
        </div>
        {open && <EnquiryForm siteKey={siteKey} courses={courses} source="Floating Enquiry" context={ctx || undefined} />}
      </div>
    </dialog>
    </>
  );
}
