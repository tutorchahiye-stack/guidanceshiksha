"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import CollegeCard from "./CollegeCard";
import {
  CATEGORY_LABEL,
  DEPARTMENTS,
  GROUP_KEY,
  GROUP_PARAM,
  LEVELS,
  OWNERSHIPS,
  deptFromParam,
  deptSlug,
  type CollegeCategory,
  type CollegeListItem,
} from "@/data/colleges";

type Sort = "name" | "fee" | "city";
type F = { q: string; group: string[]; own: string[]; city: string[]; dept: string[]; course: string[]; level: string[]; fee: string[]; sort: Sort };
const EMPTY: F = { q: "", group: [], own: [], city: [], dept: [], course: [], level: [], fee: [], sort: "name" };

const FEE_BUCKETS: { key: string; label: string; test: (m: number | null) => boolean }[] = [
  { key: "u1", label: "Up to ₹1 lakh", test: (m) => m != null && m < 1e5 },
  { key: "1-3", label: "₹1 – 3 lakh", test: (m) => m != null && m >= 1e5 && m < 3e5 },
  { key: "3-6", label: "₹3 – 6 lakh", test: (m) => m != null && m >= 3e5 && m < 6e5 },
  { key: "6p", label: "Above ₹6 lakh", test: (m) => m != null && m >= 6e5 },
  { key: "na", label: "Fee on request", test: (m) => m == null },
];

const list = (v: string | null) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);

function parse(sp: URLSearchParams, cities: string[]): F {
  const sort = sp.get("sort");
  return {
    q: sp.get("q") ?? "",
    group: list(sp.get("group")).map((g) => GROUP_PARAM[g.toLowerCase()]).filter(Boolean).map((c) => GROUP_KEY[c as CollegeCategory]),
    own: list(sp.get("own")).map((o) => OWNERSHIPS.find((x) => x.toLowerCase() === o.toLowerCase())).filter((x): x is (typeof OWNERSHIPS)[number] => !!x),
    city: list(sp.get("city")).map((c) => cities.find((x) => x.toLowerCase() === c.toLowerCase())).filter((x): x is string => !!x),
    dept: list(sp.get("dept")).map((d) => deptFromParam(d)).filter((x): x is NonNullable<typeof x> => !!x),
    course: list(sp.get("course")),
    level: list(sp.get("level")).map((l) => LEVELS.find((x) => x.toLowerCase() === l.toLowerCase())).filter((x): x is (typeof LEVELS)[number] => !!x),
    fee: list(sp.get("fee")).filter((k) => FEE_BUCKETS.some((b) => b.key === k)),
    sort: sort === "fee" || sort === "city" ? sort : "name",
  };
}

function toQs(f: F) {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.group.length) p.set("group", f.group.join(","));
  if (f.own.length) p.set("own", f.own.join(","));
  if (f.city.length) p.set("city", f.city.join(","));
  if (f.dept.length) p.set("dept", f.dept.map(deptSlug).join(","));
  if (f.course.length) p.set("course", f.course.join(","));
  if (f.level.length) p.set("level", f.level.join(","));
  if (f.fee.length) p.set("fee", f.fee.join(","));
  if (f.sort !== "name") p.set("sort", f.sort);
  return p.toString();
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function courseMatch(name: string, sel: string) {
  return new RegExp(`(^|[^a-z0-9])${esc(sel.toLowerCase())}($|[^a-z0-9])`).test(name.toLowerCase());
}

function apply(items: CollegeListItem[], f: F) {
  const s = f.q.trim().toLowerCase();
  const out = items.filter((c) => {
    if (f.group.length && !f.group.includes(GROUP_KEY[c.category])) return false;
    if (f.own.length && !f.own.includes(c.ownership)) return false;
    if (f.city.length && !f.city.includes(c.city)) return false;
    if (f.fee.length && !f.fee.some((k) => FEE_BUCKETS.find((b) => b.key === k)?.test(c.feeMin))) return false;
    if (f.dept.length && !c.programmes.some((p) => f.dept.includes(p[1]))) return false;
    if (f.level.length && !c.programmes.some((p) => f.level.includes(p[2]))) return false;
    // dept + level + course are evaluated on the same programme when combined
    if (f.course.length && !c.programmes.some((p) => f.course.some((x) => courseMatch(p[0], x)) && (!f.dept.length || f.dept.includes(p[1])) && (!f.level.length || f.level.includes(p[2])))) return false;
    if (s && !`${c.name} ${c.shortName} ${c.city} ${c.state} ${c.affiliation} ${c.programmes.map((p) => p[0]).join(" ")}`.toLowerCase().includes(s)) return false;
    return true;
  });
  const byName = (a: CollegeListItem, b: CollegeListItem) => a.name.localeCompare(b.name);
  if (f.sort === "fee") out.sort((a, b) => (a.feeMin ?? Infinity) - (b.feeMin ?? Infinity) || byName(a, b));
  else if (f.sort === "city") out.sort((a, b) => a.city.localeCompare(b.city) || byName(a, b));
  else out.sort(byName);
  return out;
}

const box = "h-[18px] w-[18px] flex-none accent-[var(--red)]";
const inp = "block w-full min-w-0 rounded-lg border border-[#cdd6e4] bg-white px-3 py-2.5 text-[15px] focus:border-[var(--navy)]";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-1.5 inline-block border-b-2 border-[var(--yel)] pb-1 font-[family-name:var(--f-head)] text-[16px] font-semibold text-[var(--navy)]">{title}</legend>
      <div>{children}</div>
    </fieldset>
  );
}

function Checks({ idp, options, value, onChange, scroll }: { idp: string; options: { v: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; scroll?: boolean }) {
  return (
    <ul className={scroll ? "max-h-52 overflow-y-auto pr-1" : ""}>
      {options.map((o) => {
        const id = `${idp}-${o.v}`;
        const on = value.includes(o.v);
        return (
          <li key={o.v}>
            <label htmlFor={id} className="flex min-h-9 cursor-pointer items-center gap-2.5 py-0.5 text-[15px]">
              <input id={id} type="checkbox" className={box} checked={on} onChange={() => onChange(on ? value.filter((x) => x !== o.v) : [...value, o.v])} />
              <span className="min-w-0 [overflow-wrap:anywhere]">{o.label}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function CourseSelect({ idp, options, value, onChange }: { idp: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState("");
  const shown = useMemo(() => {
    const s = t.trim().toLowerCase();
    return options.filter((o) => !value.includes(o) && (!s || o.toLowerCase().includes(s))).slice(0, 40);
  }, [options, value, t]);
  return (
    <div>
      <label htmlFor={`${idp}-cs`} className="sr-only">Search courses</label>
      <input id={`${idp}-cs`} type="search" value={t} onChange={(e) => setT(e.target.value)} placeholder="Search courses, e.g. B.Tech, MBA" className={inp} />
      {value.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Selected courses">
          {value.map((v) => (
            <li key={v}>
              <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} className="chip cursor-pointer !bg-[var(--navy)] !text-white" aria-label={`Remove course ${v}`}>
                {v} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <ul className="mt-1 max-h-44 overflow-y-auto pr-1" aria-label="Course options">
        {shown.map((o) => (
          <li key={o}>
            <button type="button" onClick={() => onChange([...value, o])} className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-1 py-0.5 text-left text-[15px] hover:bg-[#EAF0FF]">
              <span aria-hidden="true" className="text-[var(--red)]">+</span>
              <span className="min-w-0 [overflow-wrap:anywhere]">{o}</span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="py-1 text-sm text-[var(--muted)]">No matching course</li>}
      </ul>
    </div>
  );
}

type PanelProps = { idp: string; f: F; set: (p: Partial<F>) => void; cities: string[]; courseOptions: string[]; onClear: () => void };

function FilterPanel({ idp, f, set, cities, courseOptions, onClear }: PanelProps) {
  const catOpts = (Object.keys(CATEGORY_LABEL) as CollegeCategory[]).map((c) => ({ v: GROUP_KEY[c], label: CATEGORY_LABEL[c] }));
  return (
    <div className="grid gap-5">
      <Group title="Search">
        <label htmlFor={`${idp}-q`} className="sr-only">Search colleges</label>
        <input id={`${idp}-q`} type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="College, city or course" className={inp} />
      </Group>
      <Group title="Category"><Checks idp={`${idp}-g`} options={catOpts} value={f.group} onChange={(group) => set({ group })} /></Group>
      <Group title="Ownership"><Checks idp={`${idp}-o`} options={OWNERSHIPS.map((o) => ({ v: o, label: o }))} value={f.own} onChange={(own) => set({ own })} /></Group>
      <Group title="Department"><Checks idp={`${idp}-d`} options={DEPARTMENTS.map((d) => ({ v: d, label: d }))} value={f.dept} onChange={(dept) => set({ dept })} scroll /></Group>
      <Group title="Course / programme"><CourseSelect idp={idp} options={courseOptions} value={f.course} onChange={(course) => set({ course })} /></Group>
      <Group title="Level"><Checks idp={`${idp}-l`} options={LEVELS.map((l) => ({ v: l, label: l }))} value={f.level} onChange={(level) => set({ level })} /></Group>
      <Group title="City"><Checks idp={`${idp}-c`} options={cities.map((c) => ({ v: c, label: c }))} value={f.city} onChange={(city) => set({ city })} scroll /></Group>
      <Group title="Approx. fee">
        <Checks idp={`${idp}-f`} options={FEE_BUCKETS.map((b) => ({ v: b.key, label: b.label }))} value={f.fee} onChange={(fee) => set({ fee })} />
        <p className="mt-1 text-[12.5px] leading-snug text-[var(--muted)]">Indicative figures from official sources, only where known. Always confirm with the college.</p>
      </Group>
      <button type="button" onClick={onClear} className="btn ghost lg">Clear all filters</button>
    </div>
  );
}

const PAGE = 24;

export default function CollegeExplorer({ colleges, qs: spStr = "" }: { colleges: CollegeListItem[]; qs?: string }) {
  const idp = useId().replace(/:/g, "");
  const cities = useMemo(() => Array.from(new Set(colleges.map((c) => c.city))).sort(), [colleges]);
  const courseOptions = useMemo(() => {
    const cnt = new Map<string, number>();
    for (const c of colleges) for (const p of c.programmes) {
      const base = p[0].replace(/\s*\(.*$/, "").trim() || p[0];
      cnt.set(base, (cnt.get(base) ?? 0) + 1);
      if (base !== p[0]) cnt.set(p[0], (cnt.get(p[0]) ?? 0) + 1);
    }
    return Array.from(cnt.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map((e) => e[0]);
  }, [colleges]);

  const [f, setF] = useState<F>(() => parse(new URLSearchParams(spStr), cities));
  const lastQs = useRef(toQs(f));
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<F>(f);
  const [limit, setLimit] = useState(PAGE);
  const openBtn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  // URL -> state (menu links, back/forward)
  useEffect(() => {
    const next = parse(new URLSearchParams(spStr), cities);
    if (toQs(next) !== lastQs.current) {
      lastQs.current = toQs(next);
      setF(next);
      setLimit(PAGE);
    }
  }, [spStr, cities]);

  // state -> URL
  const commit = useCallback((n: F) => {
    setF(n);
    setLimit(PAGE);
    const qs = toQs(n);
    if (qs !== lastQs.current) {
      lastQs.current = qs;
      window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
    }
  }, []);
  const set = useCallback((p: Partial<F>) => commit({ ...f, ...p }), [commit, f]);
  const clear = () => commit({ ...EMPTY, sort: f.sort });

  const results = useMemo(() => apply(colleges, f), [colleges, f]);

  // bottom-sheet behaviour: Escape closes, body scroll lock, focus
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    sheet.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", k);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", k); };
  }, [open]);
  const closeSheet = () => { setOpen(false); openBtn.current?.focus(); };

  const chips: { k: string; label: string; remove: () => void }[] = [
    ...(f.q.trim() ? [{ k: "q", label: `“${f.q.trim()}”`, remove: () => set({ q: "" }) }] : []),
    ...f.group.map((g) => ({ k: `g${g}`, label: CATEGORY_LABEL[GROUP_PARAM[g]], remove: () => set({ group: f.group.filter((x) => x !== g) }) })),
    ...f.own.map((o) => ({ k: `o${o}`, label: o, remove: () => set({ own: f.own.filter((x) => x !== o) }) })),
    ...f.dept.map((d) => ({ k: `d${d}`, label: d, remove: () => set({ dept: f.dept.filter((x) => x !== d) }) })),
    ...f.course.map((c) => ({ k: `c${c}`, label: c, remove: () => set({ course: f.course.filter((x) => x !== c) }) })),
    ...f.level.map((l) => ({ k: `l${l}`, label: l, remove: () => set({ level: f.level.filter((x) => x !== l) }) })),
    ...f.city.map((c) => ({ k: `ci${c}`, label: c, remove: () => set({ city: f.city.filter((x) => x !== c) }) })),
    ...f.fee.map((x) => ({ k: `f${x}`, label: FEE_BUCKETS.find((b) => b.key === x)?.label ?? x, remove: () => set({ fee: f.fee.filter((y) => y !== x) }) })),
  ];

  const visible = results.slice(0, limit);

  return (
    <div className="grid items-start gap-6 min-[1100px]:grid-cols-[300px_minmax(0,1fr)]">
      {/* desktop sidebar */}
      <aside className="hidden min-[1100px]:sticky min-[1100px]:top-[70px] min-[1100px]:block min-[1100px]:max-h-[calc(100vh-86px)] min-[1100px]:overflow-y-auto" aria-label="Filter colleges">
        <div className="card">
          <h2 className="mb-3 font-[family-name:var(--f-head)] text-[19px] font-semibold text-[var(--navy)]">Filters</h2>
          <FilterPanel idp={`${idp}d`} f={f} set={set} cities={cities} courseOptions={courseOptions} onClear={clear} />
        </div>
      </aside>

      <div className="min-w-0">
        <div className="card !p-3 sm:!p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <p className="mr-auto text-[15px] font-semibold text-[var(--navy)]" role="status" aria-live="polite">
              {results.length} {results.length === 1 ? "college" : "colleges"} found
            </p>
            <button
              ref={openBtn}
              type="button"
              className="btn navy min-[1100px]:!hidden"
              onClick={() => { setDraft(f); setOpen(true); }}
              aria-haspopup="dialog"
            >
              Filters{chips.length > 0 ? ` (${chips.length})` : ""}
            </button>
            <label className="flex items-center gap-2 text-[14.5px] font-medium text-[var(--muted)]">
              Sort by
              <select value={f.sort} onChange={(e) => set({ sort: e.target.value as Sort })} className="rounded-lg border border-[#cdd6e4] bg-white px-2.5 py-2 text-[14.5px] text-[var(--text)]">
                <option value="name">Name (A–Z)</option>
                <option value="fee">Approx. fee (low to high)</option>
                <option value="city">City</option>
              </select>
            </label>
          </div>
          {chips.length > 0 && (
            <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label="Active filters">
              {chips.map((c) => (
                <li key={c.k}>
                  <button type="button" onClick={c.remove} className="chip cursor-pointer" aria-label={`Remove filter ${c.label}`}>
                    {c.label} <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
              <li><button type="button" onClick={clear} className="text-[14px] font-semibold text-[var(--red)] underline">Clear all</button></li>
            </ul>
          )}
        </div>

        {results.length === 0 ? (
          <div className="card mt-4 text-center">
            <h3 className="text-lg">No colleges match these filters</h3>
            <p className="mt-1 text-[var(--muted)]">Try removing a filter, or tell us what you are looking for and we will suggest colleges.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <button type="button" className="btn ghost" onClick={clear}>Clear filters</button>
              <button type="button" className="btn" data-enq="">Ask a counsellor</button>
            </div>
          </div>
        ) : (
          <>
            <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-4">
              {visible.map((c) => <li key={c.slug} className="flex min-w-0 [&>article]:w-full"><CollegeCard c={c} /></li>)}
            </ul>
            {results.length > limit && (
              <div className="center">
                <button type="button" className="btn ghost lg" onClick={() => setLimit(limit + PAGE)}>Show more colleges ({results.length - limit} remaining)</button>
              </div>
            )}
          </>
        )}
      </div>

      {/* mobile bottom sheet */}
      {open && (
        <div className="fixed inset-0 z-[300] min-[1100px]:hidden" role="dialog" aria-modal="true" aria-label="Filter colleges">
          <div className="absolute inset-0 bg-black/50" onClick={closeSheet} aria-hidden="true" />
          <div ref={sheet} tabIndex={-1} className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-2xl bg-white shadow-2xl outline-none">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
              <h2 className="font-[family-name:var(--f-head)] text-[19px] font-semibold text-[var(--navy)]">Filters</h2>
              <button type="button" onClick={closeSheet} aria-label="Close filters" className="grid h-10 w-10 place-items-center rounded-full text-2xl text-[var(--muted)] hover:bg-[var(--bg)]">×</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              <FilterPanel idp={`${idp}m`} f={draft} set={(p) => setDraft((d) => ({ ...d, ...p }))} cities={cities} courseOptions={courseOptions} onClear={() => setDraft({ ...EMPTY, sort: draft.sort })} />
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-[var(--line)] bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
              <button type="button" className="btn ghost" onClick={() => setDraft({ ...EMPTY, sort: draft.sort })}>Clear</button>
              <button type="button" className="btn" onClick={() => { commit(draft); closeSheet(); }}>
                Apply ({apply(colleges, draft).length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Reads the URL query on the client (useSearchParams) and feeds it to the explorer. The page is statically generated:
 * wrap this in <Suspense fallback={<CollegeExplorer colleges={...} />}> so the default list is in the prerendered HTML (SEO)
 * and filters from the URL (?course=..&city=..) are applied after hydration.
 */
export function CollegeExplorerLive({ colleges }: { colleges: CollegeListItem[] }) {
  const sp = useSearchParams();
  return <CollegeExplorer colleges={colleges} qs={sp.toString()} />;
}
