/** Shared directory loaders (colleges + programmes, departments/courses/categories, exams). DB first, static fallback. */
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { collegeProgrammes, colleges, courseCategories, courses, departments, exams } from "../db/schema";
import type { SiteKey } from "../db/enums";
import {
  COLLEGES, CATEGORY_LABEL, deptFromParam, deptSlug, parseFee, toListItem,
  type College, type CollegeCategory, type CollegeListItem, type Department, type Level, type Ownership, type Programme,
} from "@/data/colleges";
import { COURSE_CATEGORIES, DEPT_INFO, type CourseCategory, type DeptInfo } from "@/data/courses";
import { EXAMS_LIST, type ExamEntry, type ExamGroup } from "@/data/exams-list";
import { cached, orFallback } from "./cache";
import { globalTag } from "./tags";

// ------------------------------------------------------------------------------------------------ colleges
const TYPE_OF: Record<CollegeCategory, College["type"]> = { ipu: "IPU Affiliated", "ncr-private": "NCR Private", deemed: "Deemed University" };

async function loadColleges(): Promise<College[] | null> {
  const rows = await db.select().from(colleges).where(and(isNull(colleges.deletedAt), eq(colleges.hidden, false))).orderBy(asc(colleges.sortOrder), asc(colleges.name));
  if (!rows.length) return null;
  const progs = await db.select().from(collegeProgrammes).orderBy(asc(collegeProgrammes.sortOrder));
  const byCollege = new Map<string, Programme[]>();
  for (const p of progs) {
    const list = byCollege.get(p.collegeId) ?? [];
    list.push({ name: p.name, dept: p.dept as Department, level: p.level as Level, duration: p.duration ?? undefined, intake: p.intake ?? undefined });
    byCollege.set(p.collegeId, list);
  }
  return rows.map((r): College => {
    const category: CollegeCategory = r.category === "deemed" || r.category === "ncr-private" ? r.category : "ipu";
    const city = r.city || "Delhi-NCR"; // never claim Delhi when the source did not give a city
    const programmeList = byCollege.get(r.id) ?? [];
    const approxFee = r.approxFeeText ? { text: r.approxFeeText, sourceUrl: r.approxFeeSourceUrl ?? undefined } : null;
    const address = r.address || city;
    const about = r.about ?? "";
    return {
      slug: r.slug, name: r.name, shortName: r.shortName || r.name, category, ownership: (r.ownership as Ownership) ?? (category === "deemed" ? "Deemed" : "Private"),
      city, state: r.state ?? "", address, established: r.established ?? undefined, affiliation: r.affiliation ?? "", approvals: r.approvals, website: r.website ?? undefined,
      programmeList, programmes: programmeList.map((p) => p.name), programmeNames: programmeList.map((p) => p.name), approxFee, about, description: about,
      highlights: r.highlights, contact: { phone: r.contactPhone ?? undefined, email: r.contactEmail ?? undefined }, sources: r.sources, verified: r.verified,
      type: TYPE_OF[category], location: address.replace(new RegExp(`,?\\s*${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "") || address,
      departments: Array.from(new Set(programmeList.map((p) => p.dept))), levels: Array.from(new Set(programmeList.map((p) => p.level))), feeMin: parseFee(approxFee?.text)?.min,
    };
  });
}

/** All visible colleges (tag `global:colleges`). */
export const getAllColleges = (): Promise<College[]> =>
  orFallback("colleges", () => cached(["colleges"], loadColleges, { tags: [globalTag("colleges")] }), () => COLLEGES);
export const getCollege = async (slug: string): Promise<College | undefined> => (await getAllColleges()).find((c) => c.slug === slug);
export async function getRelatedColleges(c: College, n = 4): Promise<College[]> {
  return (await getAllColleges()).filter((x) => x.slug !== c.slug && x.category === c.category && x.city === c.city).slice(0, n);
}

export type CollegeFilters = {
  /** ipu | ncr | ncr-private | deemed */
  group?: string; city?: string; state?: string; dept?: string; level?: string; ownership?: string; course?: string; q?: string; maxFee?: number; verified?: boolean;
};
const GROUPS: Record<string, CollegeCategory> = { ipu: "ipu", ncr: "ncr-private", "ncr-private": "ncr-private", deemed: "deemed" };
const norm = (s: string) => s.trim().toLowerCase();

export function filterColleges(list: College[], f: CollegeFilters): College[] {
  const cat = f.group ? GROUPS[norm(f.group)] : undefined;
  const dept = f.dept ? deptFromParam(f.dept) : undefined;
  const q = f.q ? norm(f.q) : "";
  const course = f.course ? norm(f.course) : "";
  return list.filter((c) =>
    (!f.group || c.category === cat) &&
    (!f.city || norm(c.city) === norm(f.city)) &&
    (!f.state || norm(c.state) === norm(f.state)) &&
    (!f.dept || (dept ? c.departments.includes(dept) : false)) &&
    (!f.level || c.levels.some((l) => norm(l) === norm(f.level!))) &&
    (!f.ownership || norm(c.ownership) === norm(f.ownership)) &&
    (!course || c.programmeNames.some((p) => norm(p).includes(course))) &&
    (f.maxFee === undefined || (c.feeMin !== undefined && c.feeMin <= f.maxFee)) &&
    (!f.verified || c.verified) &&
    (!q || [c.name, c.shortName, c.city, CATEGORY_LABEL[c.category], ...c.programmeNames].some((s) => norm(s).includes(q))));
}

/** Filtered + paginated colleges as light list items (what the explorer / `GET /api/public/colleges` return). */
export async function getColleges(f: CollegeFilters = {}, page: { limit?: number; offset?: number } = {}): Promise<{ items: CollegeListItem[]; total: number }> {
  const all = filterColleges(await getAllColleges(), f);
  const offset = page.offset ?? 0;
  const slice = page.limit ? all.slice(offset, offset + page.limit) : all.slice(offset);
  return { items: slice.map(toListItem), total: all.length };
}

// ------------------------------------------------------------------------------------------------ departments / courses
async function loadDepartments(): Promise<DeptInfo[] | null> {
  const deps = await db.select().from(departments).where(isNull(departments.deletedAt)).orderBy(asc(departments.sortOrder));
  if (!deps.length) return null;
  const cs = await db.select().from(courses).where(isNull(courses.deletedAt)).orderBy(asc(courses.sortOrder));
  return deps.map((d) => ({
    dept: d.title as Department, blurb: d.blurb ?? "", eligibility: d.eligibility ?? "", exams: d.exams,
    courses: cs.filter((c) => c.departmentId === d.id).map((c) => ({ name: c.name, level: c.level as DeptInfo["courses"][number]["level"] })),
  }));
}
/** Departments with their curated courses (tag `global:courses`). */
export const getDepartments = (): Promise<DeptInfo[]> =>
  orFallback("departments", () => cached(["departments"], loadDepartments, { tags: [globalTag("courses")] }), () => DEPT_INFO);
export const getDepartmentSlug = deptSlug;

async function loadCourseCategories(): Promise<(CourseCategory & { siteKeys: string[] })[] | null> {
  const rows = await db.select().from(courseCategories).orderBy(asc(courseCategories.sortOrder));
  if (!rows.length) return null;
  return rows.filter((r) => r.published).map((r) => ({
    slug: r.slug, title: r.title, group: (r.programmeGroup ?? "Sciences & Humanities") as CourseCategory["group"], summary: r.summary ?? "", programmes: r.programmes,
    eligibility: r.eligibility ?? "", sites: r.siteKeys as CourseCategory["sites"], siteKeys: r.siteKeys,
  }));
}
/** Course category cards for a site (tag `global:courses`). */
export async function getCourseCategories(key: SiteKey): Promise<CourseCategory[]> {
  const all = await orFallback<CourseCategory[]>("course-categories", () => cached(["course-categories"], loadCourseCategories, { tags: [globalTag("courses")] }), () => COURSE_CATEGORIES);
  return all.filter((c) => c.sites.includes(key));
}

// ------------------------------------------------------------------------------------------------ exams
async function loadExams(): Promise<ExamEntry[] | null> {
  const rows = await db.select().from(exams).orderBy(asc(exams.sortOrder));
  if (!rows.length) return null;
  return rows.filter((r) => r.published).map((r): ExamEntry => ({
    slug: r.slug, name: r.name, full: r.fullName ?? r.name, group: (r.examGroup ?? "University Admissions") as ExamGroup, body: r.conductingBody ?? "", level: r.level ?? "", mode: r.mode ?? "",
    short: r.short ?? "", about: r.about ?? "", usedFor: r.usedFor, eligibility: r.eligibility, documents: r.documents, pattern: r.pattern, website: r.website ?? "",
    collegesQuery: r.collegesQuery ?? "", verify: r.verify, related: r.related,
  }));
}
/** Published entrance exams (tag `global:exams`). */
export const getExams = (): Promise<ExamEntry[]> => orFallback("exams", () => cached(["exams"], loadExams, { tags: [globalTag("exams")] }), () => EXAMS_LIST);
export const getExam = async (slug: string): Promise<ExamEntry | undefined> => (await getExams()).find((e) => e.slug === slug);
