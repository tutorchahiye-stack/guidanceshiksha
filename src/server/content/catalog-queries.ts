/**
 * Directory queries for the colleges / courses / exams pages: scoped college index (rows for the list UI), per-college extras
 * (pincode, area, region, accepted exams, official-source dates), nearby colleges, course index + detail.
 * DB first (through ./directory + cached extras), static fallback, never throws. Everything is scoped by the site's catalogScope.
 */
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { areas, cities, collegeExams, colleges as collegesTbl, courses as coursesTbl, exams as examsTbl } from "../db/schema";
import type { SiteKey } from "../db/enums";
import { parseFee, type College } from "@/data/colleges";
import type { ExamEntry } from "@/data/exams-list";
import { COURSES, type CourseDef } from "@/data/seo/courses";
import { normProgramme } from "@/data/seo-landing";
import { deptInScope, levelInScope } from "@/lib/catalog-scope";
import { affGroup, baseOf, branchMatches, deriveExams, type CIRow, type ExamOpt } from "@/lib/college-index";
import { cached, orFallback } from "./cache";
import { globalTag } from "./tags";
import { getAllColleges, getExams } from "./directory";
import { getDepartmentsScoped, type CatalogCourse } from "./catalog";
import { getSiteSettings } from "./settings";
import { defaultCatalogScope } from "./catalog-scope";

// ------------------------------------------------------------------------------------------------ extras (geo + exams)
export type CollegeExtra = { pin?: string; area?: string; region?: "delhi" | "ncr" | "other"; exams: string[]; fetchedAt?: string; lat?: number; lng?: number };

async function loadExtras(): Promise<Record<string, CollegeExtra> | null> {
  const rows = await db
    .select({ slug: collegesTbl.slug, pin: collegesTbl.pincode, fetchedAt: collegesTbl.fetchedAt, lat: collegesTbl.latitude, lng: collegesTbl.longitude, region: cities.region, area: areas.name })
    .from(collegesTbl)
    .leftJoin(cities, eq(cities.id, collegesTbl.cityId))
    .leftJoin(areas, eq(areas.id, collegesTbl.areaId))
    .where(isNull(collegesTbl.deletedAt));
  if (!rows.length) return null;
  const ce = await db.select({ slug: collegesTbl.slug, exam: examsTbl.slug }).from(collegeExams)
    .innerJoin(collegesTbl, eq(collegesTbl.id, collegeExams.collegeId)).innerJoin(examsTbl, eq(examsTbl.id, collegeExams.examId));
  const out: Record<string, CollegeExtra> = {};
  for (const r of rows) out[r.slug] = { pin: r.pin ?? undefined, area: r.area ?? undefined, region: r.region ?? undefined, exams: [], fetchedAt: r.fetchedAt ? r.fetchedAt.toISOString() : undefined, lat: r.lat ?? undefined, lng: r.lng ?? undefined };
  for (const e of ce) out[e.slug]?.exams.push(e.exam);
  return out;
}
const getExtras = (): Promise<Record<string, CollegeExtra>> =>
  orFallback<Record<string, CollegeExtra>>("college-extras", () => cached(["college-extras"], loadExtras, { tags: [globalTag("colleges"), globalTag("geo"), globalTag("exams")] }), () => ({}));

const NCR_CITY = /noida|ghaziabad|gurugram|gurgaon|faridabad|sonipat|sonepat|meerut|jhajjar|rewari|bahadurgarh|greater|panipat|bhiwadi|alwar/i;
const regionOf = (city: string, state: string, x?: CollegeExtra): "delhi" | "ncr" | "other" =>
  x?.region ?? (/delhi/i.test(city) || (/delhi/i.test(state) && !NCR_CITY.test(city)) ? "delhi" : NCR_CITY.test(city) || /uttar pradesh|haryana|rajasthan/i.test(state) ? "ncr" : "other");

// ------------------------------------------------------------------------------------------------ scope
async function scopeOf(siteKey: SiteKey) {
  try { return (await getSiteSettings(siteKey)).catalogScope ?? defaultCatalogScope(siteKey); } catch { return defaultCatalogScope(siteKey); }
}
const restrictive = (s: { departments?: string[]; levels?: string[] }) => !!(s.departments?.length || s.levels?.length);

/** Colleges visible on the site, programmes narrowed to the site scope (JEE: engineering, CUET: UG). Colleges left without any programme are dropped. */
export async function getScopedColleges(siteKey: SiteKey): Promise<College[]> {
  const [all, scope] = await Promise.all([getAllColleges(), scopeOf(siteKey)]);
  if (!restrictive(scope)) return all;
  const out: College[] = [];
  for (const c of all) {
    const progs = c.programmeList.filter((p) => deptInScope(p.dept, scope) && levelInScope(p.level, scope));
    if (!progs.length) continue;
    out.push({
      ...c, programmeList: progs, programmes: progs.map((p) => p.name), programmeNames: progs.map((p) => p.name),
      departments: Array.from(new Set(progs.map((p) => p.dept))), levels: Array.from(new Set(progs.map((p) => p.level))),
    });
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ rows
const PIN_RE = /\b([1-9]\d{5})\b/;
export function toRow(c: College, x?: CollegeExtra): CIRow {
  const seen = new Set<string>();
  const top: string[] = [];
  for (const p of c.programmeList) { const b = baseOf(p.name); if (!seen.has(b)) { seen.add(b); top.push(b); } }
  const fee = parseFee(c.approxFee?.text);
  const stored = (x?.exams ?? []).filter(Boolean);
  const progs = c.programmeList.map((p) => ({ name: p.name, dept: p.dept as string, level: p.level as string }));
  const ex = stored.length ? stored : deriveExams(c.category, progs);
  return {
    s: c.slug, n: c.name, sn: c.shortName, cat: c.category, own: c.ownership, city: c.city, st: c.state, reg: regionOf(c.city, c.state, x), area: x?.area,
    pin: x?.pin ?? PIN_RE.exec(c.address)?.[1], addr: c.address, aff: c.affiliation, affG: affGroup(c.affiliation), est: c.established,
    fee: c.approxFee?.text ?? null, fmin: c.feeMin ?? fee?.min ?? null, fmax: fee?.max ?? null, ex, exD: !stored.length && ex.length > 0,
    p: c.programmeList.map((p) => [p.name, p.dept, p.level]), top: top.slice(0, 4), more: Math.max(0, seen.size - 4), web: c.website, ver: c.verified,
  };
}

export type ExamBrief = ExamOpt;
const examBrief = (e: ExamEntry): ExamBrief => ({ slug: e.slug, name: e.name, full: e.full, elig: e.eligibility[0] ?? "", group: e.group });

/** Rows for the colleges list of a site + the exams referenced by them (for the "accepted exam" facet and eligibility hint). */
export async function getCollegeIndex(siteKey: SiteKey): Promise<{ rows: CIRow[]; exams: ExamBrief[] }> {
  const [list, extras, exams] = await Promise.all([getScopedColleges(siteKey), getExtras(), getExams()]);
  const rows = list.map((c) => toRow(c, extras[c.slug]));
  const used = new Set(rows.flatMap((r) => r.ex));
  return { rows, exams: exams.filter((e) => used.has(e.slug)).map(examBrief) };
}

// ------------------------------------------------------------------------------------------------ college detail
export type CollegeDetail = {
  c: College; row: CIRow; extra: CollegeExtra;
  /** Official links only: the stored official website + stored source URLs on the same site. */
  official: string[];
  exams: ExamBrief[];
  examsDerived: boolean;
};
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const isHttp = (u: string) => /^https?:\/\//i.test(u);
export function officialLinks(c: College): string[] {
  const out: string[] = [];
  const web = c.website && isHttp(c.website) ? c.website : "";
  if (web) out.push(web);
  const wh = hostOf(web);
  const official = (u: string) => { const h = hostOf(u); return !!h && ((wh && (h === wh || h.endsWith(`.${wh}`) || wh.endsWith(`.${h}`))) || (!wh && /\.(ac|edu|gov)\.in$|\.edu$|\.nic\.in$/.test(h))); };
  for (const s of [...c.sources, c.approxFee?.sourceUrl ?? ""]) if (isHttp(s) && official(s) && !out.includes(s)) out.push(s);
  return out;
}

export async function getCollegeDetail(siteKey: SiteKey, slug: string): Promise<CollegeDetail | null> {
  const [list, extras, exams] = await Promise.all([getScopedColleges(siteKey), getExtras(), getExams()]);
  const c = list.find((x) => x.slug === slug);
  if (!c) return null;
  const extra = extras[slug] ?? { exams: [] };
  const row = toRow(c, extra);
  return { c, row, extra, official: officialLinks(c), exams: row.ex.map((s) => exams.find((e) => e.slug === s)).filter((e): e is ExamEntry => !!e).map(examBrief), examsDerived: row.exD };
}

/** Same pincode / area / city / category first. Always returns other colleges (never the one itself). */
export async function getNearbyColleges(siteKey: SiteKey, slug: string, n = 6): Promise<CIRow[]> {
  const [list, extras] = await Promise.all([getScopedColleges(siteKey), getExtras()]);
  const rows = list.map((c) => toRow(c, extras[c.slug]));
  const me = rows.find((r) => r.s === slug);
  if (!me) return [];
  const score = (r: CIRow) =>
    (me.pin && r.pin === me.pin ? 6 : 0) + (me.pin && r.pin && r.pin.slice(0, 4) === me.pin.slice(0, 4) ? 3 : 0) + (me.area && r.area === me.area ? 4 : 0) +
    (r.city === me.city ? 4 : 0) + (r.reg === me.reg ? 1 : 0) + (r.cat === me.cat ? 2 : 0) + (r.p.some((p) => me.p.some((q) => q[1] === p[1])) ? 1 : 0);
  return rows.filter((r) => r.s !== slug).map((r) => ({ r, k: score(r) })).filter((x) => x.k >= 3).sort((a, b) => b.k - a.k || a.r.n.localeCompare(b.r.n)).slice(0, n).map((x) => x.r);
}

// ------------------------------------------------------------------------------------------------ courses
export type CourseRow = { slug: string; name: string; short?: string; level: string; duration?: string; dept: string; deptSlug: string; n: number; code?: string };
export type CourseDept = { slug: string; title: string; blurb: string; eligibility: string; exams: { label: string; slug: string }[]; courses: CourseRow[] };

const slugOf = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const DEFS = [...COURSES].sort((a, b) => Number(!!b.parent) - Number(!!a.parent));
export function defFor(name: string, slug?: string): CourseDef | undefined {
  const bySlug = slug ? COURSES.find((d) => d.slug === slug) : undefined;
  if (bySlug) return bySlug;
  const n = normProgramme(name);
  return DEFS.find((d) => d.test.test(n) && !(d.exclude && d.exclude.test(n)));
}

/** Does a college programme belong to the catalogue course? */
export function programmeMatches(course: { name: string; aliases?: string[] }, def: CourseDef | undefined, progName: string): boolean {
  const pn = normProgramme(progName);
  if (def) return def.test.test(pn) && !(def.exclude && def.exclude.test(pn));
  const names = [course.name, ...(course.aliases ?? [])];
  if (names.some((x) => normProgramme(x) === pn)) return true;
  const cb = normProgramme(baseOf(course.name));
  if (normProgramme(baseOf(progName)) !== cb) return false;
  const branch = /\(([^)]*)\)/.exec(course.name)?.[1];
  return branch ? branchMatches(branch, progName) : true;
}

type Counted = { cc: CatalogCourse; def: CourseDef | undefined; slug: string; colleges: College[] };
async function countedCourses(siteKey: SiteKey): Promise<{ depts: { slug: string; title: string; blurb: string; eligibility: string; exams: { label: string; slug: string }[]; items: Counted[] }[]; list: College[] }> {
  const [deps, list] = await Promise.all([getDepartmentsScoped(siteKey), getScopedColleges(siteKey)]);
  return {
    list,
    depts: deps.map((d) => ({
      slug: d.slug, title: d.title, blurb: d.blurb, eligibility: d.eligibility, exams: d.exams,
      items: d.courses.map((cc) => {
        const slug = cc.slug ?? slugOf(cc.name);
        const def = defFor(cc.name, cc.slug ?? undefined);
        return { cc, def, slug, colleges: list.filter((c) => c.programmeList.some((p) => programmeMatches(cc, def, p.name))) };
      }),
    })),
  };
}
const toCourseRow = (t: Counted, d: { slug: string; title: string }): CourseRow => ({
  slug: t.slug, name: t.cc.name, short: t.cc.shortName, level: t.cc.level, duration: t.cc.duration ?? t.def?.duration, dept: d.title, deptSlug: d.slug, n: t.colleges.length, code: t.cc.code,
});

const TOP_RE = /^(b\.?\s?tech|m\.?\s?tech|mba|bba|bca|mca|b\.?\s?com|ll\.?b|ba\s?ll|b\.?\s?sc|b\.?\s?ed|b\.?\s?pharm|b\.?\s?des|b\.?\s?a\b|b\.?\s?arch|bjmc|pgdm)/i;

/** Department-wise course index (all active courses in scope) + the top courses to highlight. */
export async function getCourseIndex(siteKey: SiteKey): Promise<{ depts: CourseDept[]; top: CourseRow[]; total: number }> {
  const { depts } = await countedCourses(siteKey);
  const out: CourseDept[] = depts.map((d) => ({ slug: d.slug, title: d.title, blurb: d.blurb, eligibility: d.eligibility, exams: d.exams, courses: d.items.map((t) => toCourseRow(t, d)) }));
  const all = out.flatMap((d) => d.courses);
  const generic = all.filter((c) => TOP_RE.test(c.name) && !/\(/.test(c.name) && c.n > 0).sort((a, b) => b.n - a.n);
  const top = (generic.length >= 6 ? generic : [...generic, ...all.filter((c) => c.n > 0 && !generic.includes(c)).sort((a, b) => b.n - a.n)]).slice(0, 12);
  return { depts: out, top, total: all.length };
}

export type CourseDetail = {
  course: CourseRow; dept: Omit<CourseDept, "courses">; def?: CourseDef; description?: string; eligibility: string[];
  colleges: CIRow[]; related: CourseRow[]; exams: ExamBrief[];
};
const bullets = (t?: string | null): string[] => (t ?? "").split(/(?<=[.;])\s+|\n+/).map((s) => s.replace(/[;]+$/, "").trim()).filter((s) => s.length > 3);

export async function getCourseDetail(siteKey: SiteKey, slug: string): Promise<CourseDetail | null> {
  const { depts, list } = await countedCourses(siteKey);
  let found: { t: Counted; d: (typeof depts)[number] } | undefined;
  for (const d of depts) { const t = d.items.find((x) => x.slug === slug); if (t) { found = { t, d }; break; } }
  if (!found) return null;
  const { t, d } = found;
  const [extras, examsAll, dbRow] = await Promise.all([
    getExtras(), getExams(),
    orFallback<{ shortDescription?: string; eligibility?: string } | null>("course-detail", () => cached(["course-detail", slug], async () => {
      const r = await db.select({ sd: coursesTbl.shortDescription, el: coursesTbl.eligibility }).from(coursesTbl).where(and(eq(coursesTbl.slug, slug), isNull(coursesTbl.deletedAt)));
      return r[0] ? { shortDescription: r[0].sd ?? undefined, eligibility: r[0].el ?? undefined } : {};
    }, { tags: [globalTag("courses")] }), () => null),
  ]);
  const row = toCourseRow(t, d);
  const rows = t.colleges.map((c) => toRow(c, extras[c.slug])).sort((a, b) => a.n.localeCompare(b.n));
  const same = d.items.filter((x) => x.slug !== slug);
  const base = normProgramme(baseOf(t.cc.name));
  const related = [...same.filter((x) => normProgramme(baseOf(x.cc.name)) === base), ...same.filter((x) => normProgramme(baseOf(x.cc.name)) !== base && x.cc.level === t.cc.level).sort((a, b) => b.colleges.length - a.colleges.length)]
    .slice(0, 8).map((x) => toCourseRow(x, d));
  const examSlugs = new Set<string>([...(t.def?.exams ?? []), ...d.exams.map((e) => e.slug)]);
  const elig = bullets(dbRow?.eligibility);
  return {
    course: row, dept: { slug: d.slug, title: d.title, blurb: d.blurb, eligibility: d.eligibility, exams: d.exams }, def: t.def,
    description: dbRow?.shortDescription || t.def?.summary,
    eligibility: elig.length ? elig : t.def?.eligibility.length ? t.def.eligibility : bullets(d.eligibility),
    colleges: rows, related, exams: examsAll.filter((e) => examSlugs.has(e.slug)).map(examBrief),
  };
}

/** All course slugs (every site) for generateStaticParams. */
export async function getAllCourseSlugs(): Promise<string[]> {
  const { depts } = await countedCourses("guidance");
  return Array.from(new Set(depts.flatMap((d) => d.items.map((t) => t.slug))));
}

// ------------------------------------------------------------------------------------------------ exams
/** Colleges that accept an exam (stored college_exams first, otherwise the usual route for the college type). */
export async function getCollegesForExam(siteKey: SiteKey, examSlug: string): Promise<CIRow[]> {
  const { rows } = await getCollegeIndex(siteKey);
  return rows.filter((r) => r.ex.includes(examSlug));
}

/** List rows for an arbitrary set of colleges (SEO landing pages: city / course / course x city). */
export async function getRowsFor(list: College[]): Promise<CIRow[]> {
  const extras = await getExtras();
  return list.map((c) => toRow(c, extras[c.slug]));
}
