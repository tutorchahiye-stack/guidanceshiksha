"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import "@/styles/search.css";
import { Mark, TYPE_LABEL, TYPE_ORDER, TypeIcon, searchItems, useSearchIndex, type SearchItem } from "./search-shared";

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
  const box = useRef<HTMLDivElement>(null);

  const results = useMemo(() => (q.trim() ? searchItems(items, q, 80) : []), [items, q]);
  const shown = useMemo(() => {
    const out: SearchItem[] = [];
    for (const t of TYPE_ORDER) out.push(...results.filter((r) => r.t === t).slice(0, 3));
    return out.slice(0, 8);
  }, [results]);

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);

  const go = (url: string) => { if (q.trim()) saveRecent(q.trim()); setOpen(false); router.push(url); };
  const all = () => { const s = q.trim(); if (s) { saveRecent(s); setOpen(false); router.push(`/search?q=${encodeURIComponent(s)}`); } };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, shown.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[active] && q.trim()) go(shown[active].url); else all(); }
    else if (e.key === "Escape") setOpen(false);
  };
  let last: string | null = null;
  return (
    <div className="ss-bar" role="search">
      <div className="wrap">
        <div className="ss-box" ref={box}>
          <div className="ss-field">
            <Image className="ss-brand" src={`/brand/${siteKey}_brand/${siteKey}-icon.webp`} alt="" width={22} height={22} />
            <input type="search" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label="Search the site" placeholder="Search colleges, courses, exams, notices..."
              role="combobox" aria-expanded={open} aria-controls="ss-list" aria-autocomplete="list" aria-activedescendant={open && shown[active] ? `ss-o${active}` : undefined}
              value={q} onFocus={() => { load(); setRecent(readRecent()); setOpen(true); }} onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true); }} onKeyDown={onKey} />
            {q && <button type="button" className="ss-clear" aria-label="Clear search" onClick={() => { setQ(""); setActive(0); }}>&times;</button>}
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
      </div>
    </div>
  );
}
