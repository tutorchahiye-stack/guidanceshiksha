"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import "@/styles/search.css";
import { Mark, TYPE_LABEL, TYPE_ORDER, TypeIcon, searchItems, useSearchIndex, type SearchType } from "./search-shared";

const SUGGEST = ["B.Tech", "MBA", "JEE Main", "CUET", "Fee structure", "Admission process"];

/** /search results: same fuzzy engine as the header bar, with type filter chips. */
export function SearchResults() {
  const sp = useSearchParams();
  const q = (sp.get("q") ?? "").trim();
  const { items, ready } = useSearchIndex(true);
  const qType = sp.get("type");
  const city = sp.get("city") ?? "";
  const [type, setType] = useState<SearchType | "all">(qType && TYPE_ORDER.includes(qType as SearchType) ? (qType as SearchType) : "all");
  const results = useMemo(() => (q ? searchItems(items, q, 300).filter((r) => !city || r.t !== "college" || (r.sub.split(" | ")[0] ?? "").trim() === city) : []), [items, q, city]);
  const counts = useMemo(() => TYPE_ORDER.map((t) => [t, results.filter((r) => r.t === t).length] as const).filter(([, n]) => n > 0), [results]);
  const list = type === "all" ? results : results.filter((r) => r.t === type);
  return (
    <>
      <h1 style={{ fontSize: 28 }}>{q ? <>Results for &ldquo;{q}&rdquo;</> : "Search"}</h1>
      {counts.length > 0 && (
        <div className="sr-chips" role="group" aria-label="Filter by type">
          <button type="button" className="sr-chip" aria-pressed={type === "all"} onClick={() => setType("all")}>All ({results.length})</button>
          {counts.map(([t, n]) => <button type="button" key={t} className="sr-chip" aria-pressed={type === t} onClick={() => setType(t)}>{TYPE_LABEL[t]} ({n})</button>)}
        </div>
      )}
      <div className="sr-list" aria-live="polite">
        {list.map((r, i) => (
          <Link key={r.url + i} href={r.url} className="sr-card">
            <TypeIcon t={r.t} />
            <span><b><Mark text={r.title} q={q} /></b>{r.sub && <small>{r.sub}</small>}</span>
            <span className="sr-tag">{TYPE_LABEL[r.t]}</span>
          </Link>
        ))}
      </div>
      {(!q || (ready && list.length === 0)) && (
        <div style={{ marginTop: 14 }}>
          <p>{q ? "No results found. Check the spelling or try one of these:" : "Type in the search bar above, or try:"}</p>
          <div className="sr-sug">{SUGGEST.map((s) => <Link key={s} className="sr-chip" style={{ display: "inline-flex", alignItems: "center" }} href={`/search?q=${encodeURIComponent(s)}`}>{s}</Link>)}</div>
        </div>
      )}
    </>
  );
}
