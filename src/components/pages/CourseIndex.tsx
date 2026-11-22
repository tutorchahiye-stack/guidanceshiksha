"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import "@/styles/colleges.css";
import { shortCourseName } from "./shortCourse";
import type { CourseDept, CourseRow } from "@/server/content/catalog-queries";

const collapse = (s: string) => s.toLowerCase().replace(/[.\s()&,\-/]+/g, "");
const LEVEL_ORDER = ["UG", "PG", "Diploma", "PhD", "Certificate"];

/** Department-wise 3-column course index with instant search ("btech" finds B.Tech.). Full list is in the server-rendered HTML. */
export default function CourseIndex({ depts, top, qs = "" }: { depts: CourseDept[]; top: CourseRow[]; qs?: string }) {
  const id = useId().replace(/:/g, "");
  const [q, setQ] = useState(() => new URLSearchParams(qs).get("q") ?? "");
  const [level, setLevel] = useState(() => new URLSearchParams(qs).get("level") ?? "");
  useEffect(() => {
    const p = new URLSearchParams(qs);
    setQ(p.get("q") ?? "");
    setLevel(p.get("level") ?? "");
  }, [qs]);

  const levels = useMemo(() => {
    const s = new Set(depts.flatMap((d) => d.courses.map((c) => c.level)));
    return LEVEL_ORDER.filter((l) => s.has(l));
  }, [depts]);
  const hay = useMemo(() => new Map(depts.flatMap((d) => d.courses.map((c) => [c.slug, `${c.name} ${c.short ?? ""} ${d.title} ${c.level}`.toLowerCase()] as const))), [depts]);

  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (c: CourseRow) => {
    if (level && c.level !== level) return false;
    const h = hay.get(c.slug) ?? "";
    const hc = collapse(h);
    return tokens.every((t) => h.includes(t) || hc.includes(collapse(t)));
  };
  const view = depts.map((d) => ({ d, items: d.courses.filter(match) })).filter((x) => x.items.length > 0);
  const total = view.reduce((n, x) => n + x.items.length, 0);

  function update(nq: string, nl: string) {
    setQ(nq); setLevel(nl);
    const p = new URLSearchParams();
    if (nq.trim()) p.set("q", nq.trim());
    if (nl) p.set("level", nl);
    const s = p.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
  }

  return (
    <div>
      <div className="cx-top">
        <form className="cx-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor={`${id}q`} className="sr-only">Search courses</label>
          <input id={`${id}q`} type="search" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => update(e.target.value, level)} placeholder="Search courses, e.g. BTech, MBA, BCA, Law, Pharmacy" />
        </form>
        <div className="cx-bar">
          <p className="cx-count" role="status" aria-live="polite">{total} {total === 1 ? "course" : "courses"} in {view.length} {view.length === 1 ? "department" : "departments"}</p>
          {levels.length > 1 && (
            <div className="cf-seg" role="group" aria-label="Level" style={{ margin: 0 }}>
              <button type="button" aria-pressed={!level} onClick={() => update(q, "")}>All</button>
              {levels.map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => update(q, level === l ? "" : l)}>{l}</button>)}
            </div>
          )}
        </div>
      </div>

      {top.length > 0 && !q.trim() && !level && (
        <section style={{ marginTop: 16 }} aria-labelledby={`${id}top`}>
          <h2 id={`${id}top`} style={{ fontSize: 19, marginBottom: 10 }}>Top courses</h2>
          <ul className="ci-hot">
            {top.map((c) => (
              <li key={c.slug}><Link href={`/courses/${c.slug}`}><b>{c.short || c.name}</b><span>{c.level}{c.n > 0 ? ` · ${c.n} ${c.n === 1 ? "college" : "colleges"}` : ""}</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      {view.length === 0 ? (
        <div className="cx-empty">
          <h3 style={{ fontSize: 18 }}>No course matches &ldquo;{q}&rdquo;</h3>
          <p style={{ color: "var(--muted)", margin: "4px 0 12px" }}>Try a shorter word (for example BTech or MBA), or ask a counsellor.</p>
          <button type="button" className="btn" data-enq={q || "Course guidance"}>Ask a counsellor</button>
        </div>
      ) : (
        <div className="ci-cols">
          {view.map(({ d, items }) => (
            <section key={d.slug} className="ci-d" id={d.slug} aria-labelledby={`${id}${d.slug}`}>
              <h2 id={`${id}${d.slug}`}>{d.title}</h2>
              <ul>
                {items.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/courses/${c.slug}`}>
                      <span title={c.name}><i className="ci-lv">{c.level}</i>{c.short || shortCourseName(c.name)}</span>
                      <small>{c.n > 0 ? c.n : ""}</small>
                    </Link>
                  </li>
                ))}
              </ul>
              <footer><Link href={`/colleges?dept=${d.slug}`}>Colleges for {d.title}</Link></footer>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export function CourseIndexLive(props: { depts: CourseDept[]; top: CourseRow[] }) {
  const sp = useSearchParams();
  return <CourseIndex {...props} qs={sp.toString()} />;
}
