"use client";

import { useMemo, useState, type ReactNode } from "react";
import CollegeCard from "@/components/pages/CollegeCard";
import type { CollegeListItem } from "@/data/colleges";

const CAT_LABEL: Record<string, string> = { ipu: "IPU affiliated", "ncr-private": "Delhi-NCR private", deemed: "Deemed university" };

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-9 items-center rounded-full border px-3 py-1 text-[13.5px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy,#0B2559)] ${active ? "border-[var(--navy,#0B2559)] bg-[var(--navy,#0B2559)] text-white" : "border-[var(--line,#dfe6f3)] bg-white text-[var(--navy,#0B2559)] hover:border-[var(--navy,#0B2559)]"}`}
    >
      {children}
    </button>
  );
}

/** Filterable (college type + optional city) list of college cards. All cards are server-rendered for crawlers. */
export default function CollegeFilterList({ items, cityFilter = false, emptyHint = "No colleges match this filter." }: { items: CollegeListItem[]; cityFilter?: boolean; emptyHint?: string }) {
  const [cat, setCat] = useState("");
  const [city, setCity] = useState("");
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.category, (m.get(i.category) ?? 0) + 1);
    return [...m.entries()];
  }, [items]);
  const cities = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.city, (m.get(i.city) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);
  const shown = items.filter((i) => (!cat || i.category === cat) && (!city || i.city === city));

  return (
    <div>
      {(cats.length > 1 || (cityFilter && cities.length > 1)) && (
        <div className="mb-4 space-y-3" role="group" aria-label="Filter colleges">
          {cats.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--muted,#5b6b8c)]">Type:</span>
              <Chip active={!cat} onClick={() => setCat("")}>All ({items.length})</Chip>
              {cats.map(([k, n]) => <Chip key={k} active={cat === k} onClick={() => setCat(cat === k ? "" : k)}>{CAT_LABEL[k] ?? k} ({n})</Chip>)}
            </div>
          )}
          {cityFilter && cities.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--muted,#5b6b8c)]">City:</span>
              <Chip active={!city} onClick={() => setCity("")}>All cities</Chip>
              {cities.map(([k, n]) => <Chip key={k} active={city === k} onClick={() => setCity(city === k ? "" : k)}>{k} ({n})</Chip>)}
            </div>
          )}
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">{shown.length} colleges shown</p>
      {shown.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-4">
          {shown.map((c) => <CollegeCard key={c.slug} c={c} />)}
        </div>
      ) : (
        <p className="note">{emptyHint}</p>
      )}
    </div>
  );
}
