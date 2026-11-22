import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ui } from "@/components/pages/ui";
import type { Block } from "./content";
import { Scorecard } from "./Scorecard";
import { Helpdesk } from "./Helpdesk";

const H = ({ children }: { children?: React.ReactNode }) => (children ? <h2 className={`${ui.h2} mb-3`}>{children}</h2> : null);

/** Renders content blocks for exam-portal pages (server component; interactive blocks are client islands). */
export function Blocks({ blocks, testName, siteName }: { blocks: Block[]; testName: string; siteName: string }) {
  return (
    <div className="space-y-8">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "cards":
            return (
              <section key={i}><H>{b.title}</H>
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {b.items.map((c) => (
                    <li key={c.title} className={`${ui.card} min-w-0`}>
                      {c.icon && <span className="ib" aria-hidden><Icon n={c.icon} /></span>}
                      <h3 className={`${ui.h3} mt-2`}>{c.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{c.text}</p>
                      {c.tag && <span className={`${ui.badge} mt-2`}>{c.tag}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            );
          case "timeline":
            return (
              <section key={i}><H>{b.title}</H>
                <ol className="relative ml-2 space-y-3 border-l-2 border-slate-200 pl-5">
                  {b.items.map((t) => (
                    <li key={t.label} className={`${ui.card} relative !py-3`}>
                      <span aria-hidden className="absolute -left-[1.72rem] top-5 h-3 w-3 rounded-full border-2 border-white bg-[var(--accent,#E0243A)]" />
                      <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-[var(--navy,#0B2559)]">{t.label}</span><span className={ui.badge}>{t.value}</span></div>
                    </li>
                  ))}
                </ol>
              </section>
            );
          case "lists":
            return (
              <div key={i} className={`grid gap-4 ${b.items.length > 1 ? "md:grid-cols-3" : ""}`}>
                {b.items.map((l) => (
                  <section key={l.title} className={`${ui.card} min-w-0`}>
                    <h2 className={ui.h3}>{l.title}</h2>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {l.points.map((p) => <li key={p} className="flex gap-2"><span className="mt-0.5 shrink-0 text-[var(--accent,#E0243A)]"><Icon n="check" /></span><span>{p}</span></li>)}
                    </ul>
                  </section>
                ))}
              </div>
            );
          case "table":
            return (
              <section key={i}><H>{b.title}</H>
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[18rem] text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600"><tr>{b.head.map((h) => <th key={h} scope="col" className="px-4 py-3">{h}</th>)}</tr></thead>
                    <tbody className="divide-y divide-slate-200">
                      {b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => k === 0 ? <th key={k} scope="row" className="px-4 py-3 font-medium">{c}</th> : <td key={k} className="px-4 py-3 text-slate-700">{c}</td>)}</tr>)}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          case "downloads":
            return (
              <section key={i}><H>{b.title}</H>
                <ul className="grid gap-4 sm:grid-cols-2">
                  {b.items.map((d) => (
                    <li key={d.title} className={`${ui.card} flex min-w-0 flex-wrap items-center gap-3`}>
                      <span className="ib shrink-0" aria-hidden><Icon n="filecheck" /></span>
                      <div className="min-w-0 flex-1"><h3 className={ui.h3}>{d.title}</h3><p className="text-xs text-slate-500">{d.meta}</p></div>
                      <Link href="/registration" className="shrink-0 rounded-lg border border-[var(--navy,#0B2559)] px-3 py-1.5 text-xs font-semibold text-[var(--navy,#0B2559)]">Register to download</Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          case "steps":
            return (
              <section key={i}><H>{b.title}</H>
                <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {b.items.map((s, j) => (
                    <li key={s.title} className={`${ui.card} min-w-0`}>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--navy,#0B2559)] text-sm font-bold text-white">{j + 1}</span>
                      <h3 className={`${ui.h3} mt-2`}>{s.title}</h3><p className="mt-1 text-sm text-slate-600">{s.text}</p>
                    </li>
                  ))}
                </ol>
              </section>
            );
          case "note":
            return <p key={i} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{b.text}</p>;
          case "custom":
            return b.id === "scorecard" ? <Scorecard key={i} siteName={siteName} testName={testName} /> : <Helpdesk key={i} />;
        }
      })}
    </div>
  );
}
