"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api";
import { usePortal } from "../context";
import { FormError } from "../fields";
import { Icon } from "../Icon";
import { val } from "../types";
import { StepShell, type StepProps } from "./StepShell";

type Course = { name: string; shortName: string | null; level: string; duration: string | null; code: string | null; stream: string | null };
type Dept = { slug: string; title: string; eligibility: string; courses: Course[] };

const POPULAR: RegExp[] = [/^B\.?Tech.*(Computer|CSE|Information|Artificial|AI)/i, /^BBA\b/i, /^BCA\b/i, /^MBA\b/i, /^B\.?Com/i, /^(BA|BBA) ?LLB/i, /^B\.?Pharm/i, /^B\.?Sc/i, /^B\.?Des/i, /^BJMC/i];
const HINTS: [RegExp, string][] = [
  [/^B\.?Tech|^B\.?E\b/i, "A 4-year engineering degree with strong placement scope in IT and core industries. Entrance: JEE Main / state CET."],
  [/^MBA|^PGDM/i, "A 2-year management degree for leadership and business roles. Entrance: CAT / MAT / CMAT / state CET."],
  [/^BBA/i, "A 3-year management foundation that opens MBA and corporate paths early. Good fit for commerce or any stream."],
  [/^BCA/i, "A 3-year computer applications degree for software, data and IT jobs, with MCA as the next step."],
  [/LLB/i, "A law degree (3 or 5 years) for litigation, corporate and judiciary careers. Entrance: CLAT / CET."],
  [/^B\.?Pharm|^D\.?Pharm/i, "A pharmacy degree for pharma industry, hospital and research careers."],
  [/^B\.?Ed/i, "The teaching degree needed for school-teacher careers."],
  [/^B\.?Com/i, "A commerce degree for accounting, finance, banking and CA / CS paths."],
  [/^B\.?Sc/i, "A science degree for research, labs, teaching and further M.Sc / competitive exams."],
  [/^BJMC|^B\.?A\b|Journalism|Media/i, "A degree for media, communication and content careers."],
  [/^B\.?Des|Design/i, "A creative design degree for product, fashion, UX and communication design."],
];
const hintFor = (name: string): string => HINTS.find(([re]) => re.test(name))?.[1] ?? "Check eligibility and entrance requirements before paying the fee. Our counsellors can guide you for free.";
const sel = (d: string, c: string) => `${d}\u0001${c}`;

/** Step 1 after sign-up: pick the course from the site's catalog (grouped by department, searchable, popular first). */
export function CourseStep({ n, total, app, save }: StepProps) {
  const { config } = usePortal();
  const [depts, setDepts] = useState<Dept[] | null>(null);
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("All");
  const [picked, setPicked] = useState<{ dept: string; course: string } | null>(() => (val(app, "course") ? { dept: val(app, "inst"), course: val(app, "course") } : null));
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let live = true;
    apiFetch<Dept[]>("/api/student/catalog")
      .then((d) => { if (live) setDepts(d.length ? d : null); })
      .catch(() => { if (live) setDepts(null); })
      .finally(() => { if (live) setDepts((cur) => cur ?? []); });
    return () => { live = false; };
  }, []);

  // static fallback (catalog empty / unreachable): the old per-site institution -> programmes list
  const list: Dept[] = useMemo(() => (depts && depts.length ? depts : config.institutions.map((i) => ({
    slug: i.name, title: i.name, eligibility: "", courses: i.programmes.map((p) => ({ name: p, shortName: null, level: /^(MBA|MCA|M\.)/i.test(p) ? "PG" : "UG", duration: null, code: null, stream: null })),
  }))), [depts, config.institutions]);

  const levels = useMemo(() => ["All", ...Array.from(new Set(list.flatMap((d) => d.courses.map((c) => c.level)))).sort()], [list]);
  const needle = q.trim().toLowerCase();
  const matches = (c: Course, d: Dept) => (level === "All" || c.level === level) && (!needle || `${c.name} ${c.shortName ?? ""} ${d.title} ${c.stream ?? ""}`.toLowerCase().includes(needle));
  const filtered = useMemo(() => list.map((d) => ({ ...d, courses: d.courses.filter((c) => matches(c, d)) })).filter((d) => d.courses.length), [list, level, needle]); // eslint-disable-line react-hooks/exhaustive-deps
  const popular = useMemo(() => {
    if (needle) return [];
    const seen = new Set<string>();
    const out: { d: Dept; c: Course }[] = [];
    for (const re of POPULAR) for (const d of filtered) { const c = d.courses.find((x) => re.test(x.name) && !seen.has(x.name)); if (c) { seen.add(c.name); out.push({ d, c }); break; } }
    return out.slice(0, 8);
  }, [filtered, needle]);

  const current = picked ? list.flatMap((d) => d.courses.map((c) => ({ d, c }))).find(({ d, c }) => c.name === picked.course && (d.title === picked.dept || d.slug === picked.dept)) : undefined;
  const hint = picked ? hintFor(picked.course) : "";

  const Row = ({ d, c, compact = false }: { d: Dept; c: Course; compact?: boolean }) => {
    const on = picked?.course === c.name && (picked.dept === d.title || picked.dept === d.slug);
    return (
      <button type="button" role="radio" aria-checked={on} className={`cp-row${on ? " on" : ""}${compact ? " cp-pop" : ""}`} onClick={() => { setPicked({ dept: d.title, course: c.name }); setError(""); }}>
        <span className="cp-main"><b>{c.name}</b>{!compact && <small>{d.title}</small>}</span>
        <span className="cp-meta"><em>{c.level}</em>{c.duration && <em>{c.duration}</em>}</span>
        <span className="cp-tick" aria-hidden="true">{on ? <Icon name="check" /> : null}</span>
      </button>
    );
  };

  return (
    <StepShell n={n} total={total} icon="cap" title="Choose Your Course" onSubmit={() => {
      if (!picked) { setError("Please select a course to continue."); return "Please select a course to continue."; }
      return save({ inst: picked.dept, course: picked.course });
    }}>
      <div className="full cp">
        {picked ? (
          <div className="cp-chip" role="status">
            <span><Icon name="check" /> <b>{picked.course}</b>{current ? ` - ${current.c.level}${current.c.duration ? ", " + current.c.duration : ""}` : ""}<small>{picked.dept}</small></span>
            <button type="button" onClick={() => setPicked(null)} aria-label="Clear selected course">Change</button>
          </div>
        ) : <p className="pt-note">Select the course you want to apply for. You can change it later before paying.</p>}
        {picked && <p className="cp-why"><b>Why this course?</b> {hint}{current && list.find((d) => d.title === picked.dept)?.eligibility ? ` Eligibility: ${list.find((d) => d.title === picked.dept)!.eligibility}` : ""}</p>}

        <div className="cp-tools">
          <input type="search" aria-label="Search courses" placeholder="Search course or department (e.g. BBA, B.Tech, Law)" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <div className="cp-levels" role="group" aria-label="Course level">
            {levels.map((l) => <button type="button" key={l} className={level === l ? "on" : ""} aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>)}
          </div>
        </div>

        {depts === null && <p className="pt-note">Loading courses…</p>}
        <div role="radiogroup" aria-label="Courses">
          {popular.length > 0 && (
            <section className="cp-group">
              <h3>Popular courses</h3>
              <div className="cp-grid">{popular.map(({ d, c }) => <Row key={"p" + sel(d.slug, c.name)} d={d} c={c} compact />)}</div>
            </section>
          )}
          {filtered.map((d) => {
            const expanded = needle ? true : open[d.slug] ?? (filtered.length <= 2 || d.courses.some((c) => picked?.course === c.name));
            return (
              <section className="cp-group" key={d.slug}>
                <h3><button type="button" aria-expanded={expanded} onClick={() => setOpen((o) => ({ ...o, [d.slug]: !expanded }))}>{d.title} <small>{d.courses.length} courses</small><span aria-hidden="true">{expanded ? "−" : "+"}</span></button></h3>
                {expanded && <div className="cp-grid">{d.courses.map((c) => <Row key={sel(d.slug, c.name)} d={d} c={c} />)}</div>}
              </section>
            );
          })}
          {depts !== null && filtered.length === 0 && <p className="pt-note">No course matches your search. Clear the search or change the level filter.</p>}
        </div>
        <FormError text={error} />
      </div>
    </StepShell>
  );
}
