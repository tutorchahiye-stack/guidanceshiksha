"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import type { Notice } from "@/lib/notices";
import { NOTICE_TYPES, noticeKey } from "./noticeKey";
import { fmtDate } from "./ui";
import "@/styles/colleges.css";
import "@/styles/pages.css";

export type NoticeTab = { id: string; label: string; items: Notice[]; note?: string; /** whose notices these are, e.g. "GGSIPU (IPU)" */ by?: string };

const SIZE = 10;
const monthLabel = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const SRC_CLS: Record<string, string> = { IPU: "nb-s ipu", NTA: "nb-s nta" };

/** Notices & Updates: left filters (source, month, course type), month-grouped paginated list, right sidebar (enquiry + help) passed in by the server page. */
export default function NoticeBoard({ tabs, aside }: { tabs: NoticeTab[]; aside?: ReactNode }) {
  const uid = useId();
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && tabs.some((x) => x.id === t)) setActive(t);
  }, [tabs]);

  const items = useMemo(() => [...(tab?.items ?? [])].sort((a, b) => b.date.localeCompare(a.date)), [tab]);
  const months = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of items) m.set(n.date.slice(0, 7), (m.get(n.date.slice(0, 7)) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [items]);
  const types = useMemo(() => NOTICE_TYPES.filter(([, re]) => items.some((n) => re.test(n.title))), [items]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const re = NOTICE_TYPES.find(([k]) => k === type)?.[1];
    return items.filter((n) => (!month || n.date.startsWith(month)) && (!re || re.test(n.title)) && (!s || n.title.toLowerCase().includes(s) || n.category.toLowerCase().includes(s)));
  }, [items, q, month, type]);

  if (!tab) return null;
  const pages = Math.max(1, Math.ceil(filtered.length / SIZE));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * SIZE, cur * SIZE);
  const groups: { ym: string; rows: Notice[] }[] = [];
  for (const n of slice) {
    const ym = n.date.slice(0, 7);
    const g = groups[groups.length - 1];
    if (g && g.ym === ym) g.rows.push(n); else groups.push({ ym, rows: [n] });
  }
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - cur) <= 1);
  const select = (id: string) => {
    setActive(id); setQ(""); setMonth(""); setType(""); setPage(1);
    try { const u = new URL(window.location.href); u.searchParams.set("tab", id); window.history.replaceState(null, "", u); } catch { /* ignore */ }
  };
  const reset = () => { setQ(""); setMonth(""); setType(""); setPage(1); };
  const go = (n: number) => { setPage(n); document.getElementById(`${uid}-top`)?.scrollIntoView({ block: "start", behavior: "smooth" }); };

  return (
    <div className="nb">
      <aside className="nb-side" aria-label="Filter notices">
        <div className="nb-box">
          <h2>Source</h2>
          <div className="nb-tabs" role="group" aria-label="Notice source">
            {tabs.map((t) => (
              <button key={t.id} type="button" aria-pressed={t.id === tab.id} onClick={() => select(t.id)}>{t.label.replace(/ Notices$/, "")}<small>{t.items.length}</small></button>
            ))}
          </div>
        </div>
        <div className="nb-box">
          <h2>Month</h2>
          <div className="nb-chips">
            <button type="button" aria-pressed={!month} onClick={() => { setMonth(""); setPage(1); }}>All</button>
            {months.slice(0, 12).map(([ym, c]) => <button key={ym} type="button" aria-pressed={month === ym} onClick={() => { setMonth(month === ym ? "" : ym); setPage(1); }}>{monthLabel(ym)} <small>{c}</small></button>)}
          </div>
        </div>
        {types.length > 0 && (
          <div className="nb-box">
            <h2>Course type</h2>
            <div className="nb-chips">
              <button type="button" aria-pressed={!type} onClick={() => { setType(""); setPage(1); }}>All</button>
              {types.map(([k]) => <button key={k} type="button" aria-pressed={type === k} onClick={() => { setType(type === k ? "" : k); setPage(1); }}>{k}</button>)}
            </div>
          </div>
        )}
      </aside>

      <div className="nb-main" id={`${uid}-top`}>
        <div className="nb-bar">
          <label htmlFor={`${uid}-q`} className="sr-only">Search notices</label>
          <input id={`${uid}-q`} type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search notices" />
          <p role="status" aria-live="polite">{filtered.length} notice{filtered.length === 1 ? "" : "s"}{(q || month || type) && <button type="button" onClick={reset}>Clear</button>}</p>
        </div>
        {tab.by && <p className="nb-by">Notices by <b>{tab.by}</b>{tab.note ? `. ${tab.note}` : ""}</p>}
        {groups.length === 0 ? <p className="nb-empty">No notices match your search.</p> : groups.map((g) => (
          <section key={g.ym} className="nb-g" aria-label={monthLabel(g.ym)}>
            <h3>{monthLabel(g.ym)}</h3>
            <ul>
              {g.rows.map((n) => {
                const ext = /^https?:\/\//i.test(n.url);
                return (
                  <li key={`${n.id}-${n.url}`} className="nb-i">
                    <time dateTime={n.date}>{fmtDate(n.date)}</time>
                    <div>
                      <Link href={`/notices/${noticeKey(n)}`} className="nb-t">{n.title}</Link>
                      <div className="nb-m">
                        <span className={SRC_CLS[n.source] ?? "nb-s"}>{n.source}</span>
                        <span className="nb-c">{n.category}</span>
                        <a href={n.url} {...(ext ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>Official document{ext && <span className="sr-only"> (opens in a new tab)</span>}</a>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {pages > 1 && (
          <nav className="pg" aria-label="Pagination">
            <button type="button" className="pg-b" disabled={cur <= 1} onClick={() => go(cur - 1)}>Prev</button>
            {nums.map((n, i) => (
              <span key={n} style={{ display: "contents" }}>
                {i > 0 && n - nums[i - 1] > 1 && <span className="pg-gap">...</span>}
                <button type="button" className={`pg-b${n === cur ? " on" : ""}`} aria-current={n === cur ? "page" : undefined} onClick={() => go(n)}>{n}</button>
              </span>
            ))}
            <button type="button" className="pg-b" disabled={cur >= pages} onClick={() => go(cur + 1)}>Next</button>
          </nav>
        )}
      </div>

      {aside && <div className="nb-aside">{aside}</div>}
    </div>
  );
}
