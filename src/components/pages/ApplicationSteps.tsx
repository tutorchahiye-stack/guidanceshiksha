import { APPLICATION_STEPS } from "@/data/exams";
import { ui } from "./meta";

export default function ApplicationSteps() {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {APPLICATION_STEPS.map((s, i) => (
        <li key={s.title} className={`${ui.card} flex gap-4`}>
          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--navy,#0B2559)] text-sm font-bold text-white">{i + 1}</span>
          <div className="min-w-0">
            <h3 className={ui.h3}><span className="sr-only">Step {i + 1}: </span>{s.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
