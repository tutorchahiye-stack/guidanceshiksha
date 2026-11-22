"use client";

import { useMemo, useState, type ReactNode } from "react";
import "@/styles/colleges.css";
import CollegeRow from "@/components/pages/CollegeRow";
import { CATEGORY_NAMES, type CIRow } from "@/lib/college-index";

const PAGE = 15;

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center rounded-full border px-3 py-1 text-[13.5px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy,#0B2559)] ${active ? "border-[var(--navy,#0B2559)] bg-[var(--navy,#0B2559)] text-white" : "border-[var(--line,#dfe6f3)] bg-white text-[var(--navy,#0B2559)] hover:border-[var(--navy,#0B2559)]"}`}
    >
      {children}
    </button>
  );
}

/** Filterable (college type + optional city) list of compact college rows. The first rows are server-rendered for crawlers. */
export default function CollegeFilterList({ items, cityFilter = false, emptyHint = "No colleges match this filter." }: { items: CIRow[]; cityFilter?: boolean; emptyHint?: string }) {
  const [cat, setCat] = useState("");
  const [city, setCity] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.cat, (m.get(i.cat) ?? 0) + 1);
    return [...m.entries()];
  }, [items]);
  const cities = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.city, (m.get(i.city) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);
  const shown = items.filter((i) => (!cat || i.cat === cat) && (!city || i.city === city));
  const pick = <T,>(set: (v: T) => void, v: T) => { set(v); setLimit(PAGE); };

  return (
    <div>
      {(cats.length > 1 || (cityFilter && cities.length > 1)) && (
        <div className="mb-4 space-y-3" role="group" aria-label="Filter colleges">
          {cats.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--muted,#5b6b8c)]">Type:</span>
              <Chip active={!cat} onClick={() => pick(setCat, "")}>All ({items.length})</Chip>
              {cats.map(([k, n]) => <Chip key={k} active={cat === k} onClick={() => pick(setCat, cat === k ? "" : k)}>{CATEGORY_NAMES[k as keyof typeof CATEGORY_NAMES] ?? k} ({n})</Chip>)}
            </div>
          )}
          {cityFilter && cities.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--muted,#5b6b8c)]">City:</span>
              <Chip active={!city} onClick={() => pick(setCity, "")}>All cities</Chip>
              {cities.map(([k, n]) => <Chip key={k} active={city === k} onClick={() => pick(setCity, city === k ? "" : k)}>{k} ({n})</Chip>)}
            </div>
          )}
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">{shown.length} colleges shown</p>
      {shown.length ? (
        <>
          <ul className="cx-list" style={{ marginTop: 0 }}>
            {shown.slice(0, limit).map((r) => <li key={r.s}><CollegeRow r={r} /></li>)}
          </ul>
          {shown.length > limit && <div className="cx-more"><button type="button" className="btn ghost lg" onClick={() => setLimit(limit + PAGE)}>Show more ({shown.length - limit} remaining)</button></div>}
        </>
      ) : (
        <p className="note">{emptyHint}</p>
      )}
    </div>
  );
}
