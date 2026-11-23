"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import "@/styles/search.css";
import { Mark, TYPE_LABEL, TYPE_ORDER, TypeIcon, searchItems, useSearchIndex, type SearchItem } from "./search-shared";

const CAPS: Record<string, number> = { college: 10, course: 8, exam: 5, notice: 4, blog: 3, page: 3 };
const MAX_SHOWN = 30;
/** Popular topic chips per site (query text). */
const TOPICS: Record<string, string[]> = {
  jee: ["B.Tech", "B.Tech CSE", "AI & ML", "JEE Main", "JoSAA", "IPU CET", "ECE", "Mechanical"],
  cuet: ["CUET", "BBA", "BCA", "B.Com", "BA", "B.Sc", "LLB", "IPU CET"],
  guidance: ["B.Tech CSE", "AI & ML", "MBA", "BCA", "BBA", "LLB", "IPU CET", "CUET"],
};
/** Preferred college short names per site; only those present in the (site-scoped) index are shown. */
const COLLEGES: Record<string, string[]> = {
  jee: ["MAIT", "MSIT", "BPIT", "ADGITM", "BVCOE", "GTBIT", "NIEC", "JIIT", "ABES", "AKGEC", "KIET", "NCU", "IMS", "VIPS-TC", "DTC", "Bennett"],
  cuet: ["VIPS", "MAIMS", "JIMS", "BVICAM", "LBSIM", "TIPS", "DIAS", "BCIPS", "Amity", "Bennett", "NCU", "IMS", "MAIT", "MSIT"],
  guidance: ["MAIT", "MSIT", "BPIT", "ADGITM", "VIPS", "BVCOE", "MAIMS", "JIMS", "TIPS", "BVICAM", "DIAS", "JIIT", "ABES", "NCU", "Amity", "Bennett"],
};
type Scope = "all" | "college" | "course" | "exam";
const SCOPES: { v: Scope; l: string }[] = [{ v: "all", l: "All" }, { v: "college", l: "Colleges" }, { v: "course", l: "Courses" }, { v: "exam", l: "Exams" }];
const cityOf = (i: SearchItem) => (i.sub.split(" | ")[0] ?? "").trim();
const RECENT_KEY = "bmgi-recent-search";
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").slice(0, 5); } catch { return []; } };
const saveRecent = (q: string) => { try { const v = [q, ...readRecent().filter((x) => x !== q)].slice(0, 5); localStorage.setItem(RECENT_KEY, JSON.stringify(v)); } catch { /* ignore */ } };

/** Full-width slim site search under the header. Index loads lazily on first focus; fuzzy, grouped, keyboard friendly. */
export function SiteSearch({ siteKey }: { siteKey: string }) {
  const router = useRouter();
  const { items, load } = useSearchIndex();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [scope, setScope] = useState<Scope>("all");
  const [city, setCity] = useState("");
  const box = useRef<HTMLDivElement>(null);

  const cities = useMemo(() => {
    const n = new Map<string, number>();
    for (const i of items) if (i.t === "college") { const c = cityOf(i); if (c) n.set(c, (n.get(c) ?? 0) + 1); }
    return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 14).map(([c]) => c);
  }, [items]);
  const results = useMemo(() => {
    if (!q.trim()) return [];
    return searchItems(items, q, 400).filter((r) => (scope === "all" || r.t === scope) && (!city || r.t !== "college" || cityOf(r) === city));
  }, [items, q, scope, city]);
  const shown = useMemo(() => {
    const out: SearchItem[] = [];
    for (const t of TYPE_ORDER) out.push(...results.filter((r) => r.t === t).slice(0, scope === "all" ? (CAPS[t] ?? 3) : MAX_SHOWN));
    return out.slice(0, MAX_SHOWN);
  }, [results, scope]);
  const topics = TOPICS[siteKey] ?? TOPICS.guidance;
  const collegeChips = useMemo(() => {
    const byShort = new Map<string, SearchItem>();
    for (const i of items) if (i.t === "college") { const k = i.kw.split(" ")[0].toUpperCase(); if (!byShort.has(k)) byShort.set(k, i); }
    return (COLLEGES[siteKey] ?? COLLEGES.guidance).flatMap((n) => { const i = byShort.get(n.toUpperCase()); return i ? [{ n, url: i.url }] : []; }).slice(0, 14);
  }, [items, siteKey]);

  // Warm the (cached) index when the browser is idle so college chips appear without needing focus.
  useEffect(() => {
    const w = window as unknown as { requestIdleCallback?: (f: () => void) => number };
    const id = w.requestIdleCallback ? w.requestIdleCallback(load) : window.setTimeout(load, 1200);
    return () => { if (!w.requestIdleCallback) clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (open) document.getElementById(`ss-o${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);

  const go = (url: string) => { if (q.trim()) saveRecent(q.trim()); setOpen(false); router.push(url); };
  const all = () => {
    const s = q.trim();
    if (!s) return;
    saveRecent(s); setOpen(false);
    const c = city ? `&city=${encodeURIComponent(city)}` : "";
    router.push(scope === "college" ? `/colleges?q=${encodeURIComponent(s)}${c}` : `/search?q=${encodeURIComponent(s)}${scope !== "all" ? `&type=${scope}` : ""}${c}`);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, shown.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[active] && q.trim()) go(shown[active].url); else all(); }
    else if (e.key === "Escape") setOpen(false);
  };
  let last: string | null = null;
  return (
    <div className="ss-bar" role="search" data-site={siteKey}>
      <div className="wrap">
        <div className="ss-box" ref={box}>
          <div className="ss-field">
            <svg className="ss-mag" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
            <input type="search" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label="Search the site" placeholder="Search colleges, courses, exams, notices..."
              role="combobox" aria-expanded={open} aria-controls="ss-list" aria-autocomplete="list" aria-activedescendant={open && shown[active] ? `ss-o${active}` : undefined}
              value={q} onFocus={() => { load(); setRecent(readRecent()); setOpen(true); }} onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true); }} onKeyDown={onKey} />
            {q && <button type="button" className="ss-clear" aria-label="Clear search" onClick={() => { setQ(""); setActive(0); }}>&times;</button>}
            <button type="button" className="ss-go" onClick={() => { if (shown[active] && q.trim()) go(shown[active].url); else all(); }}>Search</button>
          </div>
          {open && (q.trim() || recent.length > 0) && (
            <div className="ss-dd" id="ss-list" role="listbox" aria-label="Search results">
              {!q.trim() && (
                <>
                  <p className="ss-h">Recent searches</p>
                  {recent.map((r) => <button type="button" key={r} className="ss-recent" onClick={() => { setQ(r); setActive(0); }}>{r}</button>)}
                </>
              )}
              {q.trim() && shown.length === 0 && <p className="ss-none">{items.length ? "No matches. Try a shorter word or a course like B.Tech." : "Loading..."}</p>}
              {shown.map((r, i) => {
                const head = r.t !== last ? TYPE_LABEL[r.t] : null;
                last = r.t;
                return (
                  <div key={r.t + r.url + i}>
                    {head && <p className="ss-h">{head}</p>}
                    <a id={`ss-o${i}`} role="option" aria-selected={i === active} className="ss-o" href={r.url} onMouseMove={() => setActive(i)} onClick={(e) => { e.preventDefault(); go(r.url); }}>
                      <TypeIcon t={r.t} />
                      <span className="ss-t"><b><Mark text={r.title} q={q} /></b>{r.sub && <small>{r.sub}</small>}</span>
                    </a>
                  </div>
                );
              })}
              {q.trim() && shown.length > 0 && <button type="button" className="ss-all" onClick={all}>See all results for &ldquo;{q.trim()}&rdquo;</button>}
            </div>
          )}
        </div>
        <div className="ss-panel">
          <div className="ss-filters" role="group" aria-label="Search filters">
            <span className="ss-fl"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z" /></svg>Filter</span>
            <div className="ss-segs">
              {SCOPES.map((o) => <button key={o.v} type="button" className="ss-seg" aria-pressed={scope === o.v} onClick={() => { setScope(o.v); setActive(0); }}>{o.l}</button>)}
            </div>
            <label className="ss-city"><span>City</span>
              <select value={city} onChange={(e) => { setCity(e.target.value); setActive(0); }} aria-label="Filter colleges by city">
                <option value="">All cities</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <div className="ss-lists">
            <div className="ss-box2">
              <p className="ss-bt">Popular searches</p>
              <p className="ss-pop">{topics.map((t) => <Link key={t} href={`/search?q=${encodeURIComponent(t)}`}>{t}</Link>)}</p>
            </div>
            {collegeChips.length > 0 && (
              <div className="ss-box2">
                <p className="ss-bt">Popular colleges</p>
                <p className="ss-pop">
                  {collegeChips.map((c) => <Link key={c.n} href={c.url}>{c.n}</Link>)}
                  <Link className="ss-more" href="/colleges">All colleges &rarr;</Link>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
