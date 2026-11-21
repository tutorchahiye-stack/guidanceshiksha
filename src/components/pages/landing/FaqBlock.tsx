import { JsonLd } from "@/components/pages/meta";
import RichText, { stripLinks } from "./RichText";

export type FaqItem = { q: string; a: string };

/** FAQPage structured data for a list of Q&As (links stripped to plain text). */
export function faqLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: stripLinks(f.a) } })),
  };
}

/** Accessible FAQ accordion (native details) + FAQPage JSON-LD. */
export default function FaqBlock({ items, title = "Frequently asked questions", id = "faq", allow }: { items: FaqItem[]; title?: string; id?: string; allow?: (href: string) => boolean }) {
  if (!items.length) return null;
  return (
    <section id={id} className="mt-10 scroll-mt-24" aria-labelledby={`${id}-h`}>
      <JsonLd data={faqLd(items)} />
      <h2 id={`${id}-h`} className="text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl">{title}</h2>
      <div className="mt-4 space-y-3">
        {items.map((f) => (
          <details key={f.q} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm open:border-[var(--navy,#0B2559)]">
            <summary className="flex min-h-8 cursor-pointer list-none items-start justify-between gap-3 text-[15px] font-semibold text-[var(--navy,#0B2559)] [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 [overflow-wrap:anywhere]">{f.q}</span>
              <span aria-hidden className="mt-0.5 text-lg leading-none transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-[15px] leading-7 text-slate-700"><RichText text={f.a} allow={allow} /></p>
          </details>
        ))}
      </div>
    </section>
  );
}
