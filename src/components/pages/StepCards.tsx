import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { Step } from "@/data/admission";
import { ui } from "./meta";

/** Numbered step cards with icon, text and optional link. */
export default function StepCards({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s.title} className={`${ui.card} relative flex min-w-0 flex-col`}>
          <div className="flex items-center gap-3">
            <span className="ib" aria-hidden><Icon n={s.icon} /></span>
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Step {i + 1}</span>
          </div>
          <h3 className="mt-3 text-base font-semibold text-[var(--navy,#0B2559)]">{s.title}</h3>
          <p className="mt-1 flex-1 text-sm leading-6 text-slate-600">{s.text}</p>
          {s.cta && <Link href={s.cta.href} className="mt-3 text-sm font-semibold text-[var(--accent,#E0243A)] hover:underline">{s.cta.label} &rarr;</Link>}
        </li>
      ))}
    </ol>
  );
}
