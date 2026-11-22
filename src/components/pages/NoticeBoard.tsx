"use client";
import { useEffect, useId, useMemo, useState } from "react";
import type { Notice } from "@/lib/notices";
import NoticeList from "./NoticeList";

export type NoticeTab = { id: string; label: string; items: Notice[]; note?: string; /** whose notices these are, e.g. "GGSIPU (IPU)" */ by?: string };

const PAGE = 10;

/** Tabbed notice board with search, category filter and "load more". Items come from the server (getNoticeGroups). */
export default function NoticeBoard({ tabs }: { tabs: NoticeTab[] }) {
  const uid = useId();
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [shown, setShown] = useState(PAGE);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];

  // ?tab=<id> deep link: read on the client so the page itself stays static (ISR).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && tabs.some((x) => x.id === t)) setActive(t);
  }, [tabs]);

  const cats = useMemo(() => ["All", ...Array.from(new Set((tab?.items ?? []).map((n) => n.category)))], [tab]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (tab?.items ?? []).filter((n) => (cat === "All" || n.category === cat) && (!s || n.title.toLowerCase().includes(s) || n.source.toLowerCase().includes(s)));
  }, [tab, q, cat]);

  if (!tab) return null;
  const select = (id: string) => {
    setActive(id); setCat("All"); setQ(""); setShown(PAGE);
    try { const u = new URL(window.location.href); u.searchParams.set("tab", id); window.history.replaceState(null, "", u); } catch { /* ignore */ }
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    select(n.id);
    document.getElementById(`${uid}-t-${n.id}`)?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Notice types" className="-mx-4 flex gap-1 overflow-x-auto border-b-2 border-slate-200 px-4 sm:mx-0 sm:px-0">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            id={`${uid}-t-${t.id}`}
            role="tab"
            type="button"
            aria-selected={t.id === tab.id}
            aria-controls={`${uid}-p`}
            tabIndex={t.id === tab.id ? 0 : -1}
            onClick={() => select(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`-mb-0.5 min-h-11 whitespace-nowrap border-b-4 px-4 text-sm font-semibold ${t.id === tab.id ? "border-[var(--accent,#E0243A)] text-[var(--accent,#E0243A)]" : "border-transparent text-slate-600 hover:text-[var(--navy,#0B2559)]"}`}
          >
            {t.label} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t.items.length}</span>
          </button>
        ))}
      </div>

      <div id={`${uid}-p`} role="tabpanel" aria-labelledby={`${uid}-t-${tab.id}`} className="pt-5">
        {tab.by && <p className="mb-1 text-base font-bold text-[var(--navy,#0B2559)]">Notices by {tab.by}</p>}
        {tab.note && <p className="mb-4 text-sm text-slate-600">{tab.note}</p>}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="min-w-0 flex-1">
            <label htmlFor={`${uid}-q`} className="sr-only">Search notices</label>
            <input id={`${uid}-q`} type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="Search notices" className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
          </div>
          <div className="sm:w-52">
            <label htmlFor={`${uid}-c`} className="sr-only">Filter by category</label>
            <select id={`${uid}-c`} value={cat} onChange={(e) => { setCat(e.target.value); setShown(PAGE); }} className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
              {cats.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <p className="mb-2 text-xs text-slate-500" aria-live="polite">{filtered.length} notice{filtered.length === 1 ? "" : "s"}</p>
        <NoticeList items={filtered.slice(0, shown)} empty="No notices match your search." by={tab.by} />
        {filtered.length > shown && (
          <div className="mt-4 text-center">
            <button type="button" onClick={() => setShown((s) => s + PAGE)} className="inline-flex min-h-11 items-center rounded-lg border border-[var(--navy,#0B2559)] px-5 text-sm font-semibold text-[var(--navy,#0B2559)] hover:bg-[var(--navy,#0B2559)] hover:text-white">
              Load more
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
