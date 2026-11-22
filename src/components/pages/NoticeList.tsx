import type { Notice } from "@/lib/notices";
import { fmtDate } from "./ui";

const SRC_STYLE: Record<string, string> = {
  IPU: "bg-blue-100 text-blue-800",
  NTA: "bg-amber-100 text-amber-800",
  Guidance: "bg-emerald-100 text-emerald-800",
  "JEE Scholarship": "bg-emerald-100 text-emerald-800",
  "CUET Scholarship": "bg-emerald-100 text-emerald-800",
};

/** Reusable list of notices. Pass items from getNotices(). */
export default function NoticeList({ items, empty = "No notices at the moment.", by }: { items: Notice[]; empty?: string; by?: string }) {
  if (!items.length) return <p className="text-sm text-slate-600">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      {items.map((n) => {
        const external = /^https?:/.test(n.url);
        return (
          <li key={n.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:gap-4">
            <time dateTime={n.date} className="inline-flex w-fit shrink-0 rounded-md bg-[var(--navy,#0B2559)] px-2.5 py-1 text-xs font-semibold text-white sm:w-28 sm:justify-center">
              {fmtDate(n.date)}
            </time>
            <div className="min-w-0 flex-1">
              <a
                href={n.url}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="text-sm font-medium leading-6 text-slate-900 hover:text-[var(--accent,#E0243A)] hover:underline [overflow-wrap:anywhere]"
              >
                {n.title}
                {external && <span className="sr-only"> (opens in a new tab)</span>}
              </a>
              <div className="mt-1 flex flex-wrap gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SRC_STYLE[n.source] ?? "bg-slate-100 text-slate-700"}`}>Notice by: {by ?? n.source}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{n.category}</span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
