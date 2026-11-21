import type { Faq } from "@/data/exams";

/** Server-rendered accessible FAQ list using native <details>. */
export default function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="space-y-3">
      {items.map((f) => (
        <details key={f.q} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm open:border-[var(--navy,#0B2559)]">
          <summary className="flex min-h-8 cursor-pointer list-none items-start justify-between gap-3 text-[15px] font-semibold text-[var(--navy,#0B2559)] [&::-webkit-details-marker]:hidden">
            <span>{f.q}</span>
            <span aria-hidden className="mt-0.5 text-lg leading-none transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 text-[15px] leading-7 text-slate-700">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
