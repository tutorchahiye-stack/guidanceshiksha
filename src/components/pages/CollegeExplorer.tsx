"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import "@/styles/colleges.css";
import CollegeRow from "./CollegeRow";
import { CheckList, FilterGroup, MultiPick, type Opt } from "./FilterControls";
import { CATEGORY_NAMES, FEE_BUCKETS, GROUP_OF, KEY_OF, baseOf, type CIRow, type ExamOpt } from "@/lib/college-index";

const TOP_COLLEGES: RegExp[] = [/^Maharaja Agrasen Institute of Technology/i, /^Maharaja Surajmal Institute of Technology/i, /^Bhagwan Parshuram Institute of Technology/i, /^Vivekananda Institute of Professional Studies$/i, /Akhilesh Das Gupta/i, /^Bharati Vidyapeeth's College of Engineering/i, /^Guru Tegh Bahadur Institute of Technology/i, /^Delhi Institute of Advanced Studies/i, /^Trinity Institute of Professional Studies/i, /^Jagan Institute of Management Studies/i, /^Bharati Vidyapeeth's Institute of Computer Applications/i, /^Institute of Innovation in Technology/i];
type SortKey = "" | "name" | "namez" | "fee" | "feehi" | "city" | "newest" | "progs";
const SORTS: SortKey[] = ["name", "namez", "fee", "feehi", "city", "newest", "progs"];
type F = { q: string; group: string[]; own: string[]; reg: string[]; st: string[]; city: string[]; area: string[]; pin: string; dept: string[]; course: string[]; level: string[]; exam: string[]; aff: string[]; fee: string[]; sort: SortKey; page: number; size: number };
const EMPTY: F = { q: "", group: [], own: [], reg: [], st: [], city: [], area: [], pin: "", dept: [], course: [], level: [], exam: [], aff: [], fee: [], sort: "", page: 1, size: 10 };
const LEVELS = ["UG", "PG", "Diploma", "PhD"];
const SIZES = [10, 20, 50];

const slug = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const list = (v: string | null) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);
const pick = (vals: string[], valid: string[]) => vals.map((v) => valid.find((x) => x.toLowerCase() === v.toLowerCase())).filter((x): x is string => !!x);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const courseMatch = (name: string, sel: string) => new RegExp(`(^|[^a-z0-9])${esc(sel.toLowerCase())}($|[^a-z0-9])`).test(name.toLowerCase());
const count = <T,>(items: T[], key: (t: T) => string | string[]) => {
  const m = new Map<string, number>();
  for (const i of items) for (const k of new Set([key(i)].flat())) if (k) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
};

type Ctx = { cats: string[]; owns: string[]; states: string[]; cities: string[]; areas: string[]; depts: string[]; affs: string[]; exams: string[] };

function parse(sp: URLSearchParams, c: Ctx): F {
  const s = sp.get("sort");
  return {
    q: sp.get("q") ?? "",
    group: list(sp.get("group")).map((g) => GROUP_OF[g.toLowerCase()]).filter(Boolean).map((k) => KEY_OF[k]),
    own: pick(list(sp.get("own")), c.owns),
    reg: list(sp.get("reg")).map((r) => r.toLowerCase()).filter((r) => r === "delhi" || r === "ncr"),
    st: pick(list(sp.get("st")), c.states),
    city: pick(list(sp.get("city")), c.cities),
    area: pick(list(sp.get("area")), c.areas),
    pin: (sp.get("pin") ?? "").replace(/\D/g, "").slice(0, 6),
    dept: list(sp.get("dept")).map((d) => c.depts.find((x) => slug(x) === slug(d) || slug(x).startsWith(slug(d)))).filter((x): x is string => !!x),
    course: list(sp.get("course")),
    level: pick(list(sp.get("level")), LEVELS),
    exam: list(sp.get("exam")).filter((e) => c.exams.includes(e)),
    aff: pick(list(sp.get("aff")), c.affs),
    fee: list(sp.get("fee")).filter((k) => FEE_BUCKETS.some((b) => b.key === k)),
    sort: SORTS.includes(s as SortKey) ? (s as SortKey) : "",
    page: Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1),
    size: SIZES.includes(parseInt(sp.get("size") ?? "", 10)) ? parseInt(sp.get("size") ?? "10", 10) : 10,
  };
}
function toQs(f: F) {
  const p = new URLSearchParams();
  const put = (k: string, v: string[]) => { if (v.length) p.set(k, v.join(",")); };
  if (f.q.trim()) p.set("q", f.q.trim());
  put("group", f.group); put("own", f.own); put("reg", f.reg); put("st", f.st); put("city", f.city); put("area", f.area);
  if (f.pin) p.set("pin", f.pin);
  put("dept", f.dept.map(slug)); put("course", f.course); put("level", f.level); put("exam", f.exam); put("aff", f.aff); put("fee", f.fee);
  if (f.sort) p.set("sort", f.sort);
  if (f.size !== 10) p.set("size", String(f.size));
  if (f.page > 1) p.set("page", String(f.page));
  return p.toString();
}

type Hay = { r: CIRow; h: string; nm: string };
function run(hay: Hay[], f: F, examNames: Map<string, string>) {
  const tokens = f.q.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const base = (pin: (r: CIRow) => boolean) => hay.filter(({ r, h }) => {
    if (f.group.length && !f.group.includes(KEY_OF[r.cat])) return false;
    if (f.own.length && !f.own.includes(r.own)) return false;
    if (f.reg.length && !f.reg.includes(r.reg)) return false;
    if (f.st.length && !f.st.includes(r.st)) return false;
    if (f.city.length && !f.city.includes(r.city)) return false;
    if (f.area.length && !(r.area && f.area.includes(r.area))) return false;
    if (f.aff.length && !f.aff.includes(r.affG)) return false;
    if (f.exam.length && !f.exam.some((e) => r.ex.includes(e))) return false;
    if (f.fee.length && !f.fee.some((k) => FEE_BUCKETS.find((b) => b.key === k)?.test(r.fmin))) return false;
    if (f.dept.length && !r.p.some((p) => f.dept.includes(p[1]))) return false;
    if (f.level.length && !r.p.some((p) => f.level.includes(p[2]))) return false;
    if (f.course.length && !r.p.some((p) => f.course.some((x) => courseMatch(p[0], x)) && (!f.dept.length || f.dept.includes(p[1])) && (!f.level.length || f.level.includes(p[2])))) return false;
    if (!pin(r)) return false;
    return tokens.every((t) => h.includes(t));
  });
  let near = false;
  let out: Hay[];
  if (f.pin.length === 6) {
    out = base((r) => r.pin === f.pin);
    if (!out.length) { near = true; out = base((r) => !!r.pin && r.pin.slice(0, 4) === f.pin.slice(0, 4)); }
  } else if (f.pin.length >= 3) out = base((r) => !!r.pin && r.pin.startsWith(f.pin));
  else out = base(() => true);

  const score = ({ r, nm }: Hay) => {
    let s = 0;
    for (const t of tokens) {
      if (nm.startsWith(t)) s += 10; else if (nm.includes(t)) s += 6;
      if (r.sn.toLowerCase().includes(t)) s += 4;
      if (r.city.toLowerCase().includes(t) || (r.area ?? "").toLowerCase().includes(t)) s += 3;
      if (r.p.some((p) => p[0].toLowerCase().includes(t))) s += 2;
      if (r.ex.some((e) => (examNames.get(e) ?? "").toLowerCase().includes(t))) s += 1;
    }
    return s;
  };
  const byName = (a: Hay, b: Hay) => a.r.n.localeCompare(b.r.n);
  // default order: well-known top IPU colleges first (MAIT, MSIT, BPIT, VIPS ...), then the other IPU colleges, then the rest, A-Z within each group
  const topRank = (a: Hay) => { const i = TOP_COLLEGES.findIndex((re) => re.test(a.r.n)); return i < 0 ? TOP_COLLEGES.length : i; };
  const ipuFirst = (a: Hay, b: Hay) => topRank(a) - topRank(b) || Number(b.r.cat === "ipu") - Number(a.r.cat === "ipu") || byName(a, b);
  const sort = f.sort || (tokens.length ? "rel" : "default");
  if (sort === "fee") out = [...out].sort((a, b) => (a.r.fmin ?? Infinity) - (b.r.fmin ?? Infinity) || byName(a, b));
  else if (sort === "feehi") out = [...out].sort((a, b) => (b.r.fmin ?? -1) - (a.r.fmin ?? -1) || byName(a, b));
  else if (sort === "city") out = [...out].sort((a, b) => a.r.city.localeCompare(b.r.city) || byName(a, b));
  else if (sort === "name") out = [...out].sort(byName);
  else if (sort === "namez") out = [...out].sort((a, b) => byName(b, a));
  else if (sort === "newest") out = [...out].sort((a, b) => (parseInt(b.r.est ?? "0", 10) || 0) - (parseInt(a.r.est ?? "0", 10) || 0) || byName(a, b));
  else if (sort === "progs") out = [...out].sort((a, b) => b.r.p.length - a.r.p.length || byName(a, b));
  else if (sort === "rel") out = [...out].map((x) => ({ x, k: score(x) })).sort((a, b) => b.k - a.k || ipuFirst(a.x, b.x)).map((e) => e.x);
  else out = [...out].sort(ipuFirst);
  return { rows: out.map((x) => x.r), near };
}

type PanelProps = { idp: string; f: F; set: (p: Partial<F>) => void; rows: CIRow[]; exams: ExamOpt[]; ctx: Ctx; onClear: () => void; hay: Hay[] };

function Panel({ idp, f, set, rows, exams, ctx, onClear }: PanelProps) {
  const o = useMemo(() => {
    const cat = count(rows, (r) => KEY_OF[r.cat]);
    const own = count(rows, (r) => r.own);
    const reg = count(rows, (r) => r.reg);
    const st = count(rows, (r) => r.st);
    const inRegion = rows.filter((r) => (!f.reg.length || f.reg.includes(r.reg)) && (!f.st.length || f.st.includes(r.st)));
    const city = count(inRegion, (r) => r.city);
    const inCity = inRegion.filter((r) => !f.city.length || f.city.includes(r.city));
    const area = count(inCity, (r) => r.area ?? "");
    const dept = count(rows, (r) => r.p.map((p) => p[1]));
    const level = count(rows, (r) => r.p.map((p) => p[2]));
    const exam = count(rows, (r) => r.ex);
    const aff = count(rows, (r) => r.affG);
    const pool = rows.filter((r) => !f.dept.length || r.p.some((p) => f.dept.includes(p[1])));
    const cc = new Map<string, number>();
    for (const r of pool) for (const p of r.p) {
      if (f.dept.length && !f.dept.includes(p[1])) continue;
      const b = baseOf(p[0]);
      for (const k of new Set([b, p[0]])) cc.set(k, (cc.get(k) ?? 0) + 1);
    }
    const sorted = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return { cat, own, reg, st, city: sorted(city), area: sorted(area), dept: sorted(dept), level, exam, aff: sorted(aff), course: sorted(cc) };
  }, [rows, f.reg, f.st, f.city, f.dept]);
  const catOpts: Opt[] = (Object.keys(CATEGORY_NAMES) as (keyof typeof CATEGORY_NAMES)[]).filter((k) => o.cat.has(KEY_OF[k])).map((k) => ({ v: KEY_OF[k], label: CATEGORY_NAMES[k], n: o.cat.get(KEY_OF[k]) }));
  const examOpts: Opt[] = exams.filter((e) => o.exam.has(e.slug)).map((e) => ({ v: e.slug, label: e.name, n: o.exam.get(e.slug) }));
  const toggleReg = (r: string) => set({ reg: f.reg.includes(r) ? f.reg.filter((x) => x !== r) : [...f.reg, r], city: [], area: [] });
  const pinNote = f.pin.length >= 3 && f.pin.length < 6 ? "Showing colleges whose pincode starts with these digits." : "";
  return (
    <div className="cf">
      <div className="cf-h"><span>Filters</span><button type="button" className="cx-clear" onClick={onClear}>Clear all</button></div>

      <FilterGroup title="Category" count={f.group.length} open><CheckList idp={`${idp}g`} options={catOpts} value={f.group} onChange={(group) => set({ group })} /></FilterGroup>

      <FilterGroup title="Location: Delhi / NCR, state, city, area" count={f.reg.length + f.st.length + f.city.length + f.area.length + (f.pin ? 1 : 0)} open>
        <div className="cf-seg" role="group" aria-label="Region">
          {(["delhi", "ncr"] as const).filter((r) => o.reg.has(r)).map((r) => (
            <button key={r} type="button" aria-pressed={f.reg.includes(r)} onClick={() => toggleReg(r)}>{r === "delhi" ? "Delhi" : "NCR"} ({o.reg.get(r)})</button>
          ))}
        </div>
        {o.st.size > 1 && (
          <>
            <p className="cw-t" style={{ marginTop: 4 }}>State</p>
            <CheckList idp={`${idp}s`} options={[...o.st.entries()].sort().map(([v, n]) => ({ v, label: v, n }))} value={f.st} onChange={(st) => set({ st, city: [], area: [] })} />
          </>
        )}
        <p className="cw-t">City</p>
        <MultiPick idp={`${idp}c`} placeholder="Search city" options={o.city.map(([v, n]) => ({ v, label: v, n }))} value={f.city} onChange={(city) => set({ city, area: [] })} />
        {o.area.length > 0 && (
          <>
            <p className="cw-t">Area</p>
            <MultiPick idp={`${idp}a`} placeholder="Search area, e.g. Rohini" options={o.area.map(([v, n]) => ({ v, label: v, n }))} value={f.area} onChange={(area) => set({ area })} />
          </>
        )}
        <p className="cw-t">Pincode</p>
        <label htmlFor={`${idp}pin`} className="sr-only">Pincode</label>
        <input id={`${idp}pin`} className="cf-in" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6 digits, or first 3-5 digits" value={f.pin} onChange={(e) => set({ pin: e.target.value.replace(/\D/g, "").slice(0, 6) })} />
        {pinNote && <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 4 }}>{pinNote}</p>}
      </FilterGroup>

      <FilterGroup title="Department" count={f.dept.length}>
        <CheckList idp={`${idp}d`} options={o.dept.map(([v, n]) => ({ v, label: v, n }))} value={f.dept} onChange={(dept) => set({ dept })} scroll />
      </FilterGroup>
      <FilterGroup title="Course / branch" count={f.course.length} open={f.course.length > 0}>
        <MultiPick idp={`${idp}k`} placeholder="Search course, e.g. B.Tech, MBA, CSE" options={o.course.map(([v, n]) => ({ v, label: v, n }))} value={f.course} onChange={(course) => set({ course })} />
      </FilterGroup>
      <FilterGroup title="Level" count={f.level.length}>
        <CheckList idp={`${idp}l`} options={LEVELS.filter((l) => o.level.has(l)).map((v) => ({ v, label: v === "UG" ? "UG (Bachelor)" : v === "PG" ? "PG (Master)" : v, n: o.level.get(v) }))} value={f.level} onChange={(level) => set({ level })} />
      </FilterGroup>
      <FilterGroup title="Accepted exam" count={f.exam.length}>
        <CheckList idp={`${idp}e`} options={examOpts} value={f.exam} onChange={(exam) => set({ exam })} scroll />
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 6 }}>Exam shown is the usual route for that college type unless the college lists it. Verify on the official site.</p>
      </FilterGroup>
      <FilterGroup title="Ownership" count={f.own.length}>
        <CheckList idp={`${idp}o`} options={ctx.owns.filter((v) => o.own.has(v)).map((v) => ({ v, label: v, n: o.own.get(v) }))} value={f.own} onChange={(own) => set({ own })} />
      </FilterGroup>
      <FilterGroup title="Approx. fee (per year)" count={f.fee.length}>
        <CheckList idp={`${idp}f`} options={FEE_BUCKETS.map((b) => ({ v: b.key, label: b.label }))} value={f.fee} onChange={(fee) => set({ fee })} />
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 6 }}>Indicative, only where known from official sources.</p>
      </FilterGroup>
      <FilterGroup title="Affiliation" count={f.aff.length}>
        <CheckList idp={`${idp}af`} options={o.aff.map(([v, n]) => ({ v, label: v, n }))} value={f.aff} onChange={(aff) => set({ aff })} scroll />
      </FilterGroup>
    </div>
  );
}

export default function CollegeExplorer({ rows, exams, qs: spStr = "", rail }: { rows: CIRow[]; exams: ExamOpt[]; qs?: string; rail?: ReactNode }) {
  const idp = useId().replace(/:/g, "");
  const ctx = useMemo<Ctx>(() => {
    const u = (f: (r: CIRow) => string | undefined) => Array.from(new Set(rows.map(f).filter((x): x is string => !!x))).sort();
    return {
      cats: ["ipu", "ncr", "deemed"], owns: u((r) => r.own), states: u((r) => r.st), cities: u((r) => r.city), areas: u((r) => r.area),
      depts: Array.from(new Set(rows.flatMap((r) => r.p.map((p) => p[1])))).sort(), affs: u((r) => r.affG), exams: exams.map((e) => e.slug),
    };
  }, [rows, exams]);
  const examNames = useMemo(() => new Map(exams.map((e) => [e.slug, e.name])), [exams]);
  const hay = useMemo<Hay[]>(() => rows.map((r) => ({
    r, nm: r.n.toLowerCase(),
    h: `${r.n} ${r.sn} ${r.city} ${r.st} ${r.area ?? ""} ${r.pin ?? ""} ${r.addr} ${r.aff} ${r.own} ${CATEGORY_NAMES[r.cat]} ${r.reg === "ncr" ? "ncr" : r.reg} ${r.p.map((p) => `${p[0]} ${p[1]}`).join(" ")} ${r.ex.map((e) => examNames.get(e) ?? e).join(" ")}`.toLowerCase(),
  })), [rows, examNames]);

  const [f, setF] = useState<F>(() => parse(new URLSearchParams(spStr), ctx));
  const lastQs = useRef(toQs(f));
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<F>(f);
    const openBtn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = parse(new URLSearchParams(spStr), ctx);
    if (toQs(next) !== lastQs.current) { lastQs.current = toQs(next); setF(next); }
  }, [spStr, ctx]);

  const commit = useCallback((n: F) => {
    setF(n);
    const qs = toQs(n);
    if (qs !== lastQs.current) { lastQs.current = qs; window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname); }
  }, []);
  const set = useCallback((p: Partial<F>) => commit({ ...f, page: 1, ...p }), [commit, f]);
  const clear = () => commit({ ...EMPTY, sort: f.sort, size: f.size });

  const res = useMemo(() => run(hay, f, examNames), [hay, f, examNames]);
  const draftCount = useMemo(() => (open ? run(hay, draft, examNames).rows.length : 0), [open, hay, draft, examNames]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    sheet.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", k);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", k); };
  }, [open]);
  const closeSheet = () => { setOpen(false); openBtn.current?.focus(); };

  const rm = (k: keyof F, v: string) => () => set({ [k]: (f[k] as string[]).filter((x) => x !== v) } as Partial<F>);
  const examLabel = (s: string) => examNames.get(s) ?? s;
  const chips: { k: string; label: string; remove: () => void }[] = [
    ...f.group.map((v) => ({ k: `g${v}`, label: CATEGORY_NAMES[GROUP_OF[v]], remove: rm("group", v) })),
    ...f.reg.map((v) => ({ k: `r${v}`, label: v === "delhi" ? "Delhi" : "NCR", remove: rm("reg", v) })),
    ...f.st.map((v) => ({ k: `s${v}`, label: v, remove: rm("st", v) })),
    ...f.city.map((v) => ({ k: `c${v}`, label: v, remove: rm("city", v) })),
    ...f.area.map((v) => ({ k: `a${v}`, label: v, remove: rm("area", v) })),
    ...(f.pin ? [{ k: "pin", label: `PIN ${f.pin}`, remove: () => set({ pin: "" }) }] : []),
    ...f.dept.map((v) => ({ k: `d${v}`, label: v, remove: rm("dept", v) })),
    ...f.course.map((v) => ({ k: `k${v}`, label: v, remove: rm("course", v) })),
    ...f.level.map((v) => ({ k: `l${v}`, label: v, remove: rm("level", v) })),
    ...f.exam.map((v) => ({ k: `e${v}`, label: examLabel(v), remove: rm("exam", v) })),
    ...f.own.map((v) => ({ k: `o${v}`, label: v, remove: rm("own", v) })),
    ...f.aff.map((v) => ({ k: `af${v}`, label: v, remove: rm("aff", v) })),
    ...f.fee.map((v) => ({ k: `f${v}`, label: FEE_BUCKETS.find((b) => b.key === v)?.label ?? v, remove: rm("fee", v) })),
  ];
  const nFilters = chips.length;
  const results = res.rows;
  const pages = Math.max(1, Math.ceil(results.length / f.size));
  const cur = Math.min(f.page, pages);
  const visible = results.slice((cur - 1) * f.size, cur * f.size);
  const go = (n: number) => { set({ page: n }); document.querySelector(".cx-top")?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - cur) <= 1);
  const hints = f.exam.map((s) => exams.find((e) => e.slug === s)).filter((e): e is ExamOpt => !!e && !!e.elig);
  const pinCollege = f.pin.length === 6 ? rows.find((r) => r.pin === f.pin) : undefined;

  return (
    <div className={`cx${rail ? " has-rail" : ""}`}>
      <aside className="cx-filters" aria-label="Filter colleges">
        <Panel idp={`${idp}d`} f={f} set={set} rows={rows} exams={exams} ctx={ctx} onClear={clear} hay={hay} />
      </aside>

      <div>
        <div className="cx-top">
          <form className="cx-search" role="search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor={`${idp}q`} className="sr-only">Search colleges, courses, exams, city or pincode</label>
            <input id={`${idp}q`} type="search" enterKeyHint="search" autoComplete="off" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search college, course, exam, city or pincode" />
          </form>
          <div className="cx-bar">
            <p className="cx-count" role="status" aria-live="polite">{results.length} {results.length === 1 ? "college" : "colleges"} found</p>
            <button ref={openBtn} type="button" className="cx-fbtn" onClick={() => { setDraft(f); setOpen(true); }} aria-haspopup="dialog">Filters{nFilters > 0 ? ` (${nFilters})` : ""}</button>
            <label className="cx-sort">Sort
              <select value={f.sort} onChange={(e) => set({ sort: e.target.value as SortKey })}>
                <option value="">{f.q.trim() ? "Best match" : "IPU first"}</option>
                <option value="name">Name (A-Z)</option>
                <option value="namez">Name (Z-A)</option>
                <option value="city">City</option>
                <option value="fee">Fee (low to high)</option>
                <option value="feehi">Fee (high to low)</option>
                <option value="newest">Newest established</option>
                <option value="progs">Most programmes</option>
              </select>
            </label>
            <label className="cx-sort">Show
              <select value={f.size} onChange={(e) => set({ size: parseInt(e.target.value, 10) })}>
                {SIZES.map((n) => <option key={n} value={n}>{n} per page</option>)}
              </select>
            </label>
          </div>
          {chips.length > 0 && (
            <ul className="cx-chips" aria-label="Active filters">
              {chips.map((c) => (
                <li key={c.k}><button type="button" className="cx-x" onClick={c.remove} aria-label={`Remove filter ${c.label}`}><span>{c.label}</span><span aria-hidden="true">×</span></button></li>
              ))}
              <li><button type="button" className="cx-clear" onClick={clear}>Clear all</button></li>
            </ul>
          )}
          {res.near && <p className="cx-note">No college at pincode {f.pin}. Showing colleges in nearby pincodes ({f.pin.slice(0, 4)}xx).</p>}
          {pinCollege && <p className="cx-hint">PIN {f.pin}: {[pinCollege.area, pinCollege.city, pinCollege.st].filter(Boolean).join(", ")}</p>}
          {hints.map((e) => <p key={e.slug} className="cx-hint"><b>{e.name} eligibility:</b> {e.elig} Check the official notice for this year.</p>)}
        </div>

        {results.length === 0 ? (
          <div className="cx-empty">
            <h3 style={{ fontSize: 18 }}>No colleges match these filters</h3>
            <p style={{ color: "var(--muted)", margin: "4px 0 12px" }}>Remove a filter, or tell us what you need and a counsellor will suggest colleges.</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" className="btn ghost" onClick={clear}>Clear filters</button>
              <button type="button" className="btn" data-enq="">Ask a counsellor</button>
            </div>
          </div>
        ) : (
          <>
            <ul className="cx-list">
              {visible.map((r) => <li key={r.s}><CollegeRow r={r} exams={exams} /></li>)}
            </ul>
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
          </>
        )}
      </div>

      {rail && <div className="cx-rail"><div className="cx-rail-in">{rail}</div></div>}

      {open && (
        <div className="cx-sheet" role="dialog" aria-modal="true" aria-label="Filter colleges">
          <div className="cx-sheet-bg" onClick={closeSheet} aria-hidden="true" />
          <div ref={sheet} tabIndex={-1} className="cx-sheet-p">
            <div className="cx-sheet-h"><span>Filters</span><button type="button" onClick={closeSheet} aria-label="Close filters">×</button></div>
            <div className="cx-sheet-b">
              <Panel idp={`${idp}m`} f={draft} set={(p) => setDraft((d) => ({ ...d, ...p }))} rows={rows} exams={exams} ctx={ctx} onClear={() => setDraft({ ...EMPTY, q: draft.q, sort: draft.sort, size: draft.size })} hay={hay} />
            </div>
            <div className="cx-sheet-f">
              <button type="button" className="btn ghost" onClick={() => setDraft({ ...EMPTY, q: draft.q, sort: draft.sort, size: draft.size })}>Clear</button>
              <button type="button" className="btn" onClick={() => { commit(draft); closeSheet(); }}>Show {draftCount} colleges</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Reads the URL query on the client and feeds it to the explorer. The page is statically generated: wrap in
 * <Suspense fallback={<CollegeExplorer .../>}> so the default list is in the prerendered HTML (SEO) and URL filters apply after hydration.
 */
export function CollegeExplorerLive(props: { rows: CIRow[]; exams: ExamOpt[]; rail?: ReactNode }) {
  const sp = useSearchParams();
  return <CollegeExplorer {...props} qs={sp.toString()} />;
}
