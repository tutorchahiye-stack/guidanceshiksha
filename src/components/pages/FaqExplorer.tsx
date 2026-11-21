"use client";
import { useId, useMemo, useState } from "react";
import type { FaqItem } from "@/data/faqs";

/** Categorised accordion with search. Uses native <details> for accessibility. */
export default function FaqExplorer({ items, categories }: { items: FaqItem[]; categories: string[] }) {
  const uid = useId();
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((f) => (cat === "All" || f.cat === cat) && (!s || f.q.toLowerCase().includes(s) || f.a.toLowerCase().includes(s)));
  }, [items, cat, q]);

  return (
    <div>
      <label htmlFor={`${uid}-q`} className="sr-only">Search FAQs</label>
      <input id={`${uid}-q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions" className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
      <div role="group" aria-label="FAQ categories" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {["All", ...categories].map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`min-h-10 whitespace-nowrap rounded-full border px-4 text-sm font-semibold ${cat === c ? "border-[var(--navy,#0B2559)] bg-[var(--navy,#0B2559)] text-white" : "border-slate-300 bg-white text-[var(--navy,#0B2559)]"}`}>{c}</button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500" aria-live="polite">{list.length} question{list.length === 1 ? "" : "s"}</p>
      <div className="mt-2 space-y-3">
        {list.map((f) => (
          <details key={f.q} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm open:border-[var(--navy,#0B2559)]">
            <summary className="flex min-h-8 cursor-pointer list-none items-start justify-between gap-3 text-[15px] font-semibold text-[var(--navy,#0B2559)] [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">{f.q}</span>
              <span aria-hidden className="mt-0.5 text-lg leading-none transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-[15px] leading-7 text-slate-700">{f.a}</p>
            <span className="mt-2 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{f.cat}</span>
          </details>
        ))}
        {list.length === 0 && <p className="text-sm text-slate-600">No questions found. Try a different word or contact us.</p>}
      </div>
    </div>
  );
}
