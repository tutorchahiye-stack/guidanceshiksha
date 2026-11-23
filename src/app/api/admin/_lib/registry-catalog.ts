/**
 * Catalog registries for the admin: colleges (+ programmes, exams), departments, courses, exams and the geo masters
 * (states, cities, areas, pincodes). All are shared across sites (feature "colleges", not site-scoped), soft-deleted where the
 * table has deleted_at, audited, CSV-exportable and revalidate the matching public cache tag.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, asc, eq, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { makeCrud, type CrudHandlers } from "./crud";
import { slugify } from "./util";
import { dateField } from "./util";
import { int, lat, lng, optStr, pin6, refId, str, strList, urlStr, uuidStr } from "./zod-kit";
import {
  areas, cities, collegeExams, collegeProgrammes, colleges, courses, departments, examCourses, exams, pincodes, states,
} from "@/server/db/schema";
import { COLLEGE_CATEGORIES } from "@/server/db/enums";
import { db } from "@/server/db";
import { getSiteSettings } from "@/server/content/settings";
import { defaultCatalogScope } from "@/server/content/catalog-scope";
import type { SiteKey } from "@/server/db/enums";
import type { Tx } from "@/server/db";
import { plainAliases, topOf, withTop } from "@/components/admin/catalog/top";

const toNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

/** slug unique among rows of `table` (optionally within `scope`): base, base-2, base-3 ... */
export async function uniqueSlug(table: any, col: any, base: string, selfId?: string, scope?: SQL, exec: any = db): Promise<string> {
  const root = slugify(base) || "item";
  for (let i = 1; i < 200; i++) {
    const cand = i === 1 ? root : `${root}-${i}`;
    const [hit] = await exec.select({ id: table.id }).from(table).where(and(eq(col, cand), scope, selfId ? ne(table.id, selfId) : undefined)).limit(1);
    if (!hit) return cand;
  }
  return `${root}-${Date.now()}`;
}

// ============================================================================================ colleges
const programme = z.object({
  id: z.string().max(64).optional(), courseId: refId, name: str(200).min(1), dept: str(120).min(1), level: str(20), duration: optStr(40), intake: optStr(40),
  seats: z.number().int().min(0).max(100000).nullable().optional(), annualFeePaise: z.number().int().min(0).max(2_000_000_000).nullable().optional(),
  feeSourceUrl: urlStr, active: z.boolean().optional(),
});
export type ProgrammeInput = z.infer<typeof programme>;
const collegeExam = z.object({ examId: uuidStr, note: optStr(300), sourceUrl: urlStr });

export const collegeCreate = z.object({
  slug: str(120).optional(), name: str(250).min(2), shortName: optStr(60), category: z.enum(COLLEGE_CATEGORIES), ownership: optStr(40),
  city: optStr(80), state: optStr(80), stateId: refId, cityId: refId, areaId: refId, pincodeId: refId,
  pincode: z.preprocess(toNull, pin6.nullable().optional()), latitude: lat, longitude: lng,
  address: optStr(500), established: optStr(10), affiliation: optStr(200), approvals: strList.optional(), ipuCode: optStr(40),
  website: urlStr, approxFeeText: optStr(200), approxFeeSourceUrl: urlStr, about: optStr(5000), highlights: strList.optional(),
  contactPhone: optStr(40), contactEmail: z.preprocess(toNull, z.string().trim().email().max(120).nullable().optional()), sources: z.array(z.string().trim().max(600)).max(50).optional(),
  sourceUrl: urlStr, fetchedAt: dateField,
  logoKey: optStr(300), logoMediaId: refId, verified: z.boolean().optional(), featured: z.boolean().optional(), hidden: z.boolean().optional(), sortOrder: int.optional(),
  programmes: z.array(programme).max(300).optional(), exams: z.array(collegeExam).max(100).optional(),
});

/** Replace a college's programmes: update matches (id, then course, then name+level), insert new, hard-delete the rest. */
export async function saveProgrammes(tx: any, collegeId: string, list: ProgrammeInput[]): Promise<void> {
  const existing: any[] = await tx.select().from(collegeProgrammes).where(eq(collegeProgrammes.collegeId, collegeId));
  const used = new Set<string>();
  const seenCourse = new Set<string>();
  let order = 0;
  for (const p of list) {
    if (p.courseId) { if (seenCourse.has(p.courseId)) continue; seenCourse.add(p.courseId); }
    const { id, ...vals } = p;
    const free = (e: any) => !used.has(e.id);
    const hit = (id ? existing.find((e) => e.id === id && free(e)) : undefined)
      ?? (p.courseId ? existing.find((e) => free(e) && e.courseId === p.courseId) : undefined)
      ?? existing.find((e) => free(e) && e.name.toLowerCase() === p.name.toLowerCase() && e.level === p.level);
    const clean = Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== undefined));
    if (hit) { used.add(hit.id); await tx.update(collegeProgrammes).set({ ...clean, sortOrder: order++, deletedAt: null }).where(eq(collegeProgrammes.id, hit.id)); }
    else await tx.insert(collegeProgrammes).values({ collegeId, ...clean, sortOrder: order++ });
  }
  const drop = existing.filter((e) => !used.has(e.id)).map((e) => e.id);
  if (drop.length) await tx.delete(collegeProgrammes).where(inArray(collegeProgrammes.id, drop));
}

export async function saveCollegeExams(tx: any, collegeId: string, list: z.infer<typeof collegeExam>[]): Promise<void> {
  await tx.delete(collegeExams).where(eq(collegeExams.collegeId, collegeId));
  const uniq = Array.from(new Map(list.map((e) => [e.examId, e])).values());
  if (uniq.length) await tx.insert(collegeExams).values(uniq.map((e) => ({ collegeId, examId: e.examId, note: e.note ?? null, sourceUrl: e.sourceUrl ?? null })));
}

/** Keep the legacy text columns (city/state/pincode) in step with the normalised ids. */
export async function syncCollegeGeo(tx: any, row: any, data: any): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (data.cityId) { const [c] = await tx.select({ name: cities.name }).from(cities).where(eq(cities.id, data.cityId)).limit(1); if (c) patch.city = c.name; }
  if (data.stateId) { const [s] = await tx.select({ name: states.name }).from(states).where(eq(states.id, data.stateId)).limit(1); if (s) patch.state = s.name; }
  if (data.pincodeId && !data.pincode) { const [p] = await tx.select({ pin: pincodes.pincode }).from(pincodes).where(eq(pincodes.id, data.pincodeId)).limit(1); if (p) patch.pincode = p.pin; }
  if (Object.keys(patch).length) { await tx.update(colleges).set(patch).where(eq(colleges.id, row.id)); Object.assign(row, patch); }
}

const collegeCsvEnrich = async (rows: any[]): Promise<any[]> => {
  if (!rows.length) return rows;
  const ids = rows.map((r) => r.id);
  const progs: any[] = [];
  const exs: any[] = [];
  for (let i = 0; i < ids.length; i += 2000) {
    const part = ids.slice(i, i + 2000);
    progs.push(...(await db.select().from(collegeProgrammes).where(inArray(collegeProgrammes.collegeId, part)).orderBy(asc(collegeProgrammes.sortOrder))));
    exs.push(...(await db.select({ collegeId: collegeExams.collegeId, slug: exams.slug }).from(collegeExams).innerJoin(exams, eq(exams.id, collegeExams.examId)).where(inArray(collegeExams.collegeId, part))));
  }
  const areaIds = Array.from(new Set(rows.map((r) => r.areaId).filter(Boolean)));
  const areaName = new Map<string, string>();
  if (areaIds.length) for (const a of await db.select({ id: areas.id, name: areas.name }).from(areas).where(inArray(areas.id, areaIds as string[]))) areaName.set(a.id, a.name);
  return rows.map((r) => ({
    ...r, _area: r.areaId ? areaName.get(r.areaId) ?? "" : "",
    _programmes: progs.filter((p) => p.collegeId === r.id).map((p) => [p.name.replace(/[:;]/g, "-"), p.level, p.duration ?? "", p.seats ?? "", p.annualFeePaise != null ? Math.round(p.annualFeePaise / 100) : ""].join(":")).join("; "),
    _exams: exs.filter((e) => e.collegeId === r.id).map((e) => e.slug).join("|"),
  }));
};

const dt = (d: Date | null | undefined) => (d ? d.toISOString() : "");
const COLLEGE_COLS = [
  { header: "name", value: (r: any) => r.name, example: "ABC Institute of Technology" },
  { header: "short_name", value: (r: any) => r.shortName, example: "ABCIT" },
  { header: "slug", value: (r: any) => r.slug, example: "abc-institute-of-technology" },
  { header: "category", value: (r: any) => r.category, example: "ipu" },
  { header: "ownership", value: (r: any) => r.ownership, example: "Private" },
  { header: "established", value: (r: any) => r.established, example: "2001" },
  { header: "affiliation", value: (r: any) => r.affiliation, example: "GGSIPU" },
  { header: "approvals", value: (r: any) => (r.approvals ?? []).join("|"), example: "AICTE|NAAC A" },
  { header: "ipu_code", value: (r: any) => r.ipuCode, example: "123" },
  { header: "state", value: (r: any) => r.state, example: "Delhi" },
  { header: "city", value: (r: any) => r.city, example: "South West Delhi" },
  { header: "area", value: (r: any) => r._area, example: "Dwarka" },
  { header: "pincode", value: (r: any) => r.pincode, example: "110075" },
  { header: "address", value: (r: any) => r.address, example: "Sector 11, Dwarka, New Delhi" },
  { header: "latitude", value: (r: any) => r.latitude, example: "28.59" },
  { header: "longitude", value: (r: any) => r.longitude, example: "77.04" },
  { header: "website", value: (r: any) => r.website, example: "https://www.example.edu.in" },
  { header: "approx_fee_text", value: (r: any) => r.approxFeeText, example: "Rs 1.2 lakh per year (approx.)" },
  { header: "approx_fee_source_url", value: (r: any) => r.approxFeeSourceUrl, example: "https://www.example.edu.in/fees" },
  { header: "sources", value: (r: any) => (r.sources ?? []).join("|"), example: "https://www.ipu.ac.in" },
  { header: "about", value: (r: any) => r.about, example: "" },
  { header: "highlights", value: (r: any) => (r.highlights ?? []).join("|"), example: "NAAC accredited|Placement cell" },
  { header: "contact_phone", value: (r: any) => r.contactPhone, example: "" },
  { header: "contact_email", value: (r: any) => r.contactEmail, example: "" },
  { header: "verified", value: (r: any) => (r.verified ? "yes" : "no"), example: "no" },
  { header: "featured", value: (r: any) => (r.featured ? "yes" : "no"), example: "no" },
  { header: "hidden", value: (r: any) => (r.hidden ? "yes" : "no"), example: "no" },
  { header: "sort_order", value: (r: any) => r.sortOrder, example: "0" },
  { header: "fetched_at", value: (r: any) => dt(r.fetchedAt), example: "2026-01-15" },
  { header: "programmes", value: (r: any) => r._programmes, example: "B.Tech (CSE):UG:4 years:60:150000; 131:UG:4 years" },
  { header: "exams", value: (r: any) => r._exams, example: "jee-main|cuet-ug" },
];

const likeAny = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/**
 * "Visible on <site>": catalogue items are global; a site shows an item per its site_settings.catalog_scope (departments + levels, empty = everything)
 * or, for courses, when the course category lists the site (course_categories.site_keys).
 */
const SITE_KEYS = ["guidance", "jee", "cuet"];
const visKey = (q: Record<string, unknown>): string | undefined => { const v = likeAny(q.visibleOn); return v && SITE_KEYS.includes(v) ? v : undefined; };
const slugSql = (expr: SQL) => sql`trim(both '-' from regexp_replace(lower(replace(${expr}, '&', 'and')), '[^a-z0-9]+', '-', 'g'))`;
const inList = (expr: SQL, list: string[]) => sql`${expr} in (${sql.join(list.map((x) => sql`${x}`), sql`, `)})`;
const scopeSlugOf = (x: string) => x.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
async function siteScope(key: string): Promise<{ depts: string[]; levels: string[] }> {
  let sc: { departments?: string[]; levels?: string[] } | undefined;
  try { sc = (await getSiteSettings(key as SiteKey)).catalogScope ?? defaultCatalogScope(key as SiteKey); } catch { sc = defaultCatalogScope(key as SiteKey); }
  return { depts: (sc?.departments ?? []).map(scopeSlugOf).filter(Boolean), levels: (sc?.levels ?? []).map((l) => l.toLowerCase()) };
}
/** Course visible on the site: dept/level within scope, or its category lists the site. `c` = the courses table alias in the surrounding query. */
const courseVisible = (key: string, sc: { depts: string[]; levels: string[] }, c: string) => {
  const col = (n: string) => sql.raw(`${c}.${n}`);
  if (!sc.depts.length && !sc.levels.length) return sql`true`;
  const byScope = and(
    sc.depts.length ? sql`exists (select 1 from departments d where d.id = ${col("department_id")} and (d.slug in (${sql.join(sc.depts.map((x) => sql`${x}`), sql`, `)}) or ${inList(slugSql(sql`d.title`), sc.depts)}))` : undefined,
    sc.levels.length ? inList(sql`lower(${col("level")})`, sc.levels) : undefined,
  );
  return sql`(${byScope} or exists (select 1 from course_categories cc where cc.id = ${col("category_id")} and cc.site_keys @> ${JSON.stringify([key])}::jsonb))`;
};


// ============================================================================================ registries
export const DIRECTORY: Record<string, CrudHandlers> = {
  colleges: makeCrud({
    entity: "college", table: colleges, feature: "colleges", scoped: false, soft: true, tag: "colleges",
    search: [colleges.name, colleges.shortName, colleges.city, colleges.affiliation, colleges.pincode, colleges.ipuCode, colleges.slug],
    sorts: { name: colleges.name, city: colleges.city, category: colleges.category, updatedAt: colleges.updatedAt, sortOrder: colleges.sortOrder, createdAt: colleges.createdAt }, defaultSort: "name",
    filters: { category: colleges.category, city: colleges.city, ownership: colleges.ownership, cityId: colleges.cityId, stateId: colleges.stateId, areaId: colleges.areaId },
    boolFilters: { featured: colleges.featured, hidden: colleges.hidden, verified: colleges.verified },
    create: collegeCreate, bulkFields: ["featured", "hidden", "verified", "category", "ownership"],
    extraWhere: async (q) => {
      const parts: (SQL | undefined)[] = [];
      const dept = likeAny(q.departmentId);
      if (dept) parts.push(sql`exists (select 1 from college_programmes cp left join courses c on c.id = cp.course_id left join departments d on d.id = ${dept} where cp.college_id = ${colleges.id} and (c.department_id = ${dept} or cp.dept = d.title))`);
      const course = likeAny(q.courseId);
      if (course) parts.push(sql`exists (select 1 from college_programmes cp where cp.college_id = ${colleges.id} and cp.course_id = ${course})`);
      const exam = likeAny(q.examId);
      if (exam) parts.push(sql`exists (select 1 from college_exams ce where ce.college_id = ${colleges.id} and ce.exam_id = ${exam})`);
      const vis = visKey(q);
      if (vis) {
        const sc = await siteScope(vis);
        if (sc.depts.length || sc.levels.length) parts.push(sql`exists (select 1 from college_programmes cp left join courses c on c.id = cp.course_id where cp.college_id = ${colleges.id} and cp.deleted_at is null and (${courseVisible(vis, sc, "c")} or (cp.course_id is null and ${and(sc.depts.length ? inList(slugSql(sql`cp.dept`), sc.depts) : undefined, sc.levels.length ? inList(sql`lower(cp.level)`, sc.levels) : undefined)})))`);
      }
      if (likeAny(q.noSource) === "true") parts.push(sql`(${colleges.website} is null or ${colleges.website} = '' or ${colleges.approxFeeSourceUrl} is null)`);
      return parts.length ? and(...parts) : undefined;
    },
    prepare: async (d, { existing }) => {
      const out: any = { ...d };
      delete out.programmes; delete out.exams;
      if (out.slug !== undefined || (!existing && out.name)) out.slug = await uniqueSlug(colleges, colleges.slug, out.slug || out.name || existing?.name || "college", existing?.id);
      for (const k of ["ipuCode", "pincode", "website", "approxFeeSourceUrl", "sourceUrl", "contactEmail"]) if (out[k] === "") out[k] = null;
      return out;
    },
    extraGet: async (row) => ({
      programmes: await db.select().from(collegeProgrammes).where(and(eq(collegeProgrammes.collegeId, row.id), isNull(collegeProgrammes.deletedAt))).orderBy(asc(collegeProgrammes.sortOrder)),
      exams: await db.select({ examId: collegeExams.examId, note: collegeExams.note, sourceUrl: collegeExams.sourceUrl, name: exams.name, slug: exams.slug })
        .from(collegeExams).innerJoin(exams, eq(exams.id, collegeExams.examId)).where(eq(collegeExams.collegeId, row.id)),
    }),
    afterWrite: async (tx, row, data) => {
      if (data.programmes) await saveProgrammes(tx, row.id, data.programmes);
      if (data.exams) await saveCollegeExams(tx, row.id, data.exams);
      await syncCollegeGeo(tx, row, data);
    },
    csv: { filename: "colleges", columns: COLLEGE_COLS, enrich: collegeCsvEnrich },
  }),
};

// ---------------------------------------------------------------- departments / courses / exams
export const departmentCreate = z.object({
  slug: str(120).optional(), title: str(200).min(2), blurb: optStr(2000), eligibility: optStr(2000),
  exams: z.array(z.object({ label: str(120), slug: str(120) })).max(50).optional(), icon: optStr(60), sortOrder: int.optional(), active: z.boolean().optional(),
});

export const courseCreate = z.object({
  departmentId: refId, name: str(200).min(2), slug: str(120).optional(), shortName: optStr(60), level: str(20).min(1), categoryId: refId, stream: optStr(60),
  durationText: optStr(40), durationMonths: z.number().int().min(1).max(120).nullable().optional(), ipuProgrammeCode: optStr(20),
  shortDescription: optStr(1000), eligibility: optStr(2000), aliases: z.array(z.string().trim().min(1).max(120)).max(40).optional(),
  isTop: z.boolean().optional(), topOrder: int.optional(), active: z.boolean().optional(), sortOrder: int.optional(), sourceUrl: urlStr,
});

export const examCreate = z.object({
  slug: str(120).optional(), name: str(120).min(1), fullName: optStr(300), examGroup: optStr(80), conductingBody: optStr(200), level: optStr(40), mode: optStr(40), short: optStr(500), about: optStr(5000),
  usedFor: strList.optional(), eligibility: strList.optional(), eligibilityText: optStr(3000), documents: strList.optional(), pattern: strList.optional(), website: urlStr, collegesQuery: optStr(200),
  verify: strList.optional(), related: strList.optional(), sortOrder: int.optional(), published: z.boolean().optional(),
  courseIds: z.array(uuidStr).max(300).optional(), collegeIds: z.array(uuidStr).max(1000).optional(),
});

const courseCsvEnrich = async (rows: any[]): Promise<any[]> => {
  const deps = new Map((await db.select({ id: departments.id, title: departments.title }).from(departments)).map((d) => [d.id, d.title]));
  return rows.map((r) => ({ ...r, _dept: r.departmentId ? deps.get(r.departmentId) ?? "" : "" }));
};

export const COURSES: Record<string, CrudHandlers> = {
  departments: makeCrud({
    entity: "department", table: departments, feature: "colleges", scoped: false, soft: true, tag: "courses",
    search: [departments.title, departments.slug], sorts: { sortOrder: departments.sortOrder, title: departments.title, updatedAt: departments.updatedAt }, defaultSort: "sortOrder",
    boolFilters: { active: departments.active },
    create: departmentCreate, bulkFields: ["active"],
    prepare: async (d, { existing }) => ({ ...d, ...(d.slug !== undefined || (!existing && d.title) ? { slug: await uniqueSlug(departments, departments.slug, d.slug || d.title || existing?.title || "department", existing?.id) } : {}) }),
    csv: {
      filename: "departments",
      columns: [
        { header: "title", value: (r: any) => r.title, example: "Engineering" }, { header: "slug", value: (r: any) => r.slug, example: "engineering" },
        { header: "blurb", value: (r: any) => r.blurb, example: "" }, { header: "eligibility", value: (r: any) => r.eligibility, example: "10+2 with PCM" },
        { header: "sort_order", value: (r: any) => r.sortOrder, example: "0" }, { header: "active", value: (r: any) => (r.active ? "yes" : "no"), example: "yes" },
      ],
    },
  }),
  courses: makeCrud({
    entity: "course", table: courses, feature: "colleges", scoped: false, soft: true, tag: "courses",
    search: [courses.name, courses.shortName, courses.slug, courses.ipuProgrammeCode],
    sorts: { sortOrder: courses.sortOrder, name: courses.name, level: courses.level, updatedAt: courses.updatedAt, ipuProgrammeCode: courses.ipuProgrammeCode }, defaultSort: "name",
    filters: { level: courses.level, departmentId: courses.departmentId, stream: courses.stream, ipuProgrammeCode: courses.ipuProgrammeCode }, boolFilters: { active: courses.active },
    extraWhere: async (q) => {
      const parts: (SQL | undefined)[] = [];
      const vis = visKey(q);
      if (vis) parts.push(courseVisible(vis, await siteScope(vis), "courses"));
      if (likeAny(q.top) === "true") parts.push(sql`exists (select 1 from jsonb_array_elements_text(${courses.aliases}) a where a like '@top%')`);
      if (likeAny(q.noDepartment) === "true") parts.push(isNull(courses.departmentId));
      return parts.length ? and(...parts) : undefined;
    },
    create: courseCreate, bulkFields: ["active", "level", "stream"],
    prepare: async (d, { existing }) => {
      const out: any = { ...d };
      const { isTop, topOrder } = out;
      delete out.isTop; delete out.topOrder;
      if (out.slug !== undefined || (!existing && out.name)) out.slug = await uniqueSlug(courses, courses.slug, out.slug || out.name || existing?.name || "course", existing?.id);
      if (isTop !== undefined || topOrder !== undefined || out.aliases !== undefined) {
        const cur = topOf(existing?.aliases);
        const base = out.aliases !== undefined ? [...out.aliases, ...(existing?.aliases ?? []).filter((a: string) => a.startsWith("@"))] : existing?.aliases ?? [];
        out.aliases = withTop(base, isTop ?? cur.isTop, topOrder ?? cur.order);
      }
      if (out.ipuProgrammeCode === "") out.ipuProgrammeCode = null;
      return out;
    },
    extraGet: async (row) => ({ ...topOf(row.aliases), topOrder: topOf(row.aliases).order, aliasList: plainAliases(row.aliases) }),
    csv: {
      filename: "courses", enrich: courseCsvEnrich,
      columns: [
        { header: "name", value: (r: any) => r.name, example: "B.Tech (Computer Science)" }, { header: "slug", value: (r: any) => r.slug, example: "btech-computer-science" },
        { header: "short_name", value: (r: any) => r.shortName, example: "B.Tech CSE" }, { header: "level", value: (r: any) => r.level, example: "UG" },
        { header: "department", value: (r: any) => r._dept, example: "Engineering" }, { header: "stream", value: (r: any) => r.stream, example: "Science" },
        { header: "duration", value: (r: any) => r.durationText, example: "4 years" }, { header: "ipu_programme_code", value: (r: any) => r.ipuProgrammeCode, example: "131" },
        { header: "short_description", value: (r: any) => r.shortDescription, example: "" }, { header: "eligibility", value: (r: any) => r.eligibility, example: "10+2 with PCM" },
        { header: "aliases", value: (r: any) => plainAliases(r.aliases).join("|"), example: "BTech CSE|B.E. CSE" },
        { header: "top", value: (r: any) => (topOf(r.aliases).isTop ? "yes" : "no"), example: "no" }, { header: "top_order", value: (r: any) => topOf(r.aliases).order, example: "0" },
        { header: "active", value: (r: any) => (r.active ? "yes" : "no"), example: "yes" }, { header: "sort_order", value: (r: any) => r.sortOrder, example: "0" },
      ],
    },
  }),
  exams: makeCrud({
    entity: "exam", table: exams, feature: "colleges", scoped: false, soft: false, tag: "exams",
    search: [exams.name, exams.fullName, exams.slug, exams.conductingBody], sorts: { sortOrder: exams.sortOrder, name: exams.name, updatedAt: exams.updatedAt }, defaultSort: "sortOrder",
    filters: { examGroup: exams.examGroup, level: exams.level }, boolFilters: { published: exams.published },
    extraWhere: async (q) => {
      const vis = visKey(q);
      if (!vis) return undefined;
      const sc = await siteScope(vis);
      return sc.depts.length || sc.levels.length ? sql`exists (select 1 from exam_courses ec join courses c on c.id = ec.course_id where ec.exam_id = ${exams.id} and ${courseVisible(vis, sc, "c")})` : undefined;
    },
    create: examCreate, bulkFields: ["published"],
    prepare: async (d, { existing }) => {
      const out: any = { ...d };
      delete out.courseIds; delete out.collegeIds;
      if (out.slug !== undefined || (!existing && out.name)) out.slug = await uniqueSlug(exams, exams.slug, out.slug || out.name || existing?.name || "exam", existing?.id);
      return out;
    },
    extraGet: async (row) => ({
      courses: await db.select({ id: courses.id, name: courses.name, level: courses.level }).from(examCourses).innerJoin(courses, eq(courses.id, examCourses.courseId)).where(eq(examCourses.examId, row.id)),
      colleges: await db.select({ id: colleges.id, name: colleges.name, city: colleges.city }).from(collegeExams).innerJoin(colleges, eq(colleges.id, collegeExams.collegeId)).where(and(eq(collegeExams.examId, row.id), isNull(colleges.deletedAt))),
    }),
    afterWrite: async (tx: Tx, row, data) => {
      if (data.courseIds) {
        await tx.delete(examCourses).where(eq(examCourses.examId, row.id));
        const ids = Array.from(new Set<string>(data.courseIds));
        if (ids.length) await tx.insert(examCourses).values(ids.map((courseId) => ({ examId: row.id, courseId })));
      }
      if (data.collegeIds) {
        await tx.delete(collegeExams).where(eq(collegeExams.examId, row.id));
        const ids = Array.from(new Set<string>(data.collegeIds));
        if (ids.length) await tx.insert(collegeExams).values(ids.map((collegeId) => ({ collegeId, examId: row.id })));
      }
    },
    csv: {
      filename: "exams",
      columns: [
        { header: "name", value: (r: any) => r.name, example: "JEE Main" }, { header: "slug", value: (r: any) => r.slug, example: "jee-main" },
        { header: "full_name", value: (r: any) => r.fullName, example: "Joint Entrance Examination (Main)" }, { header: "exam_group", value: (r: any) => r.examGroup, example: "Engineering" },
        { header: "conducting_body", value: (r: any) => r.conductingBody, example: "NTA" }, { header: "level", value: (r: any) => r.level, example: "National" }, { header: "mode", value: (r: any) => r.mode, example: "Computer based" },
        { header: "short", value: (r: any) => r.short, example: "" }, { header: "about", value: (r: any) => r.about, example: "" },
        { header: "used_for", value: (r: any) => (r.usedFor ?? []).join("|"), example: "B.Tech|B.Arch" }, { header: "eligibility", value: (r: any) => (r.eligibility ?? []).join("|"), example: "10+2 with PCM" },
        { header: "documents", value: (r: any) => (r.documents ?? []).join("|"), example: "" }, { header: "pattern", value: (r: any) => (r.pattern ?? []).join("|"), example: "" },
        { header: "website", value: (r: any) => r.website, example: "https://jeemain.nta.nic.in" }, { header: "dates_and_notices", value: (r: any) => (r.verify ?? []).join("|"), example: "Registration: Nov-Dec|https://example.org/notice" },
        { header: "related", value: (r: any) => (r.related ?? []).join("|"), example: "" }, { header: "published", value: (r: any) => (r.published ? "yes" : "no"), example: "yes" }, { header: "sort_order", value: (r: any) => r.sortOrder, example: "0" },
      ],
    },
  }),
};

/** Legacy /api/admin/directory/[entity] registry (colleges + the catalog entities, kept for older clients such as Quick Updates). */
DIRECTORY.departments = COURSES.departments;
DIRECTORY.courses = COURSES.courses;
DIRECTORY.exams = COURSES.exams;

// ============================================================================================ geo
const stateScope = (id?: string) => (id ? eq(cities.stateId, id) : undefined);

export const stateCreate = z.object({ name: str(120).min(2), slug: str(120).optional(), code: z.preprocess(toNull, str(6).nullable().optional()), kind: z.enum(["state", "ut"]).optional(), countryCode: str(3).optional(), sortOrder: int.optional(), active: z.boolean().optional() });
export const cityCreate = z.object({
  stateId: uuidStr, name: str(120).min(2), slug: str(120).optional(), kind: z.enum(["district", "city"]).optional(), region: z.enum(["delhi", "ncr", "other"]).optional(), parentId: refId,
  aliases: z.array(z.string().trim().min(1).max(80)).max(30).optional(), latitude: lat, longitude: lng, sortOrder: int.optional(), active: z.boolean().optional(),
});
export const areaCreate = z.object({ cityId: uuidStr, name: str(160).min(2), slug: str(160).optional(), pincodeId: refId, sortOrder: int.optional(), active: z.boolean().optional() });
export const pincodeCreate = z.object({
  pincode: pin6, officeName: str(200).min(1), officeType: optStr(40), deliveryStatus: optStr(40), division: optStr(100), circle: optStr(100), district: optStr(100),
  stateId: uuidStr, cityId: refId, latitude: lat, longitude: lng, active: z.boolean().optional(),
});

export const GEO: Record<string, CrudHandlers> = {
  states: makeCrud({
    entity: "state", table: states, feature: "colleges", scoped: false, soft: true, tag: "geo",
    search: [states.name, states.code, states.slug], sorts: { name: states.name, sortOrder: states.sortOrder, code: states.code }, defaultSort: "name",
    filters: { kind: states.kind }, boolFilters: { active: states.active }, create: stateCreate, bulkFields: ["active"],
    prepare: async (d, { existing }) => ({ ...d, ...(d.slug !== undefined || (!existing && d.name) ? { slug: await uniqueSlug(states, states.slug, d.slug || d.name || existing?.name || "state", existing?.id) } : {}), ...(d.code ? { code: String(d.code).toUpperCase() } : {}) }),
    csv: { filename: "states", columns: [
      { header: "name", value: (r: any) => r.name, example: "Delhi" }, { header: "code", value: (r: any) => r.code, example: "DL" }, { header: "slug", value: (r: any) => r.slug, example: "delhi" },
      { header: "kind", value: (r: any) => r.kind, example: "ut" }, { header: "active", value: (r: any) => (r.active ? "yes" : "no"), example: "yes" },
    ] },
  }),
  cities: makeCrud({
    entity: "city", table: cities, feature: "colleges", scoped: false, soft: true, tag: "geo",
    search: [cities.name, cities.slug], sorts: { name: cities.name, sortOrder: cities.sortOrder, region: cities.region, updatedAt: cities.updatedAt }, defaultSort: "name",
    filters: { stateId: cities.stateId, region: cities.region, kind: cities.kind }, boolFilters: { active: cities.active }, create: cityCreate, bulkFields: ["active", "region"],
    prepare: async (d, { existing }) => {
      const stateId = d.stateId ?? existing?.stateId;
      return { ...d, ...(d.slug !== undefined || (!existing && d.name) ? { slug: await uniqueSlug(cities, cities.slug, d.slug || d.name || existing?.name || "city", existing?.id, stateScope(stateId)) } : {}) };
    },
    csv: { filename: "cities", enrich: async (rows) => {
      const st = new Map((await db.select({ id: states.id, name: states.name }).from(states)).map((s) => [s.id, s.name]));
      return rows.map((r) => ({ ...r, _state: st.get(r.stateId) ?? "" }));
    }, columns: [
      { header: "state", value: (r: any) => r._state, example: "Delhi" }, { header: "name", value: (r: any) => r.name, example: "South West Delhi" }, { header: "slug", value: (r: any) => r.slug, example: "south-west-delhi" },
      { header: "kind", value: (r: any) => r.kind, example: "district" }, { header: "region", value: (r: any) => r.region, example: "delhi" }, { header: "aliases", value: (r: any) => (r.aliases ?? []).join("|"), example: "" },
      { header: "latitude", value: (r: any) => r.latitude, example: "" }, { header: "longitude", value: (r: any) => r.longitude, example: "" }, { header: "active", value: (r: any) => (r.active ? "yes" : "no"), example: "yes" },
    ] },
  }),
  areas: makeCrud({
    entity: "area", table: areas, feature: "colleges", scoped: false, soft: true, tag: "geo",
    search: [areas.name, areas.slug], sorts: { name: areas.name, sortOrder: areas.sortOrder, updatedAt: areas.updatedAt }, defaultSort: "name",
    filters: { cityId: areas.cityId }, boolFilters: { active: areas.active }, create: areaCreate, bulkFields: ["active"],
    prepare: async (d, { existing }) => {
      const cityId = d.cityId ?? existing?.cityId;
      return { ...d, ...(d.slug !== undefined || (!existing && d.name) ? { slug: await uniqueSlug(areas, areas.slug, d.slug || d.name || existing?.name || "area", existing?.id, eq(areas.cityId, cityId)) } : {}) };
    },
    csv: { filename: "areas", enrich: async (rows) => {
      const cs = new Map((await db.select({ id: cities.id, name: cities.name }).from(cities)).map((c) => [c.id, c.name]));
      return rows.map((r) => ({ ...r, _city: cs.get(r.cityId) ?? "" }));
    }, columns: [
      { header: "city", value: (r: any) => r._city, example: "South West Delhi" }, { header: "name", value: (r: any) => r.name, example: "Dwarka Sector 11" }, { header: "slug", value: (r: any) => r.slug, example: "dwarka-sector-11" },
      { header: "active", value: (r: any) => (r.active ? "yes" : "no"), example: "yes" },
    ] },
  }),
  pincodes: makeCrud({
    entity: "pincode", table: pincodes, feature: "colleges", scoped: false, soft: false, tag: "geo",
    search: [pincodes.pincode, pincodes.officeName, pincodes.district], sorts: { pincode: pincodes.pincode, officeName: pincodes.officeName, updatedAt: pincodes.updatedAt }, defaultSort: "pincode",
    filters: { stateId: pincodes.stateId, cityId: pincodes.cityId, pincode: pincodes.pincode }, boolFilters: { active: pincodes.active }, create: pincodeCreate, bulkFields: ["active"],
    csv: { filename: "pincodes", enrich: async (rows) => {
      const st = new Map((await db.select({ id: states.id, name: states.name }).from(states)).map((s) => [s.id, s.name]));
      const cs = new Map((await db.select({ id: cities.id, name: cities.name }).from(cities)).map((c) => [c.id, c.name]));
      return rows.map((r) => ({ ...r, _state: st.get(r.stateId) ?? "", _city: r.cityId ? cs.get(r.cityId) ?? "" : "" }));
    }, columns: [
      { header: "pincode", value: (r: any) => r.pincode, example: "110075" }, { header: "office_name", value: (r: any) => r.officeName, example: "Dwarka Sector 11 S.O" },
      { header: "office_type", value: (r: any) => r.officeType, example: "S.O" }, { header: "delivery_status", value: (r: any) => r.deliveryStatus, example: "Delivery" },
      { header: "division", value: (r: any) => r.division, example: "" }, { header: "circle", value: (r: any) => r.circle, example: "" }, { header: "district", value: (r: any) => r.district, example: "South West Delhi" },
      { header: "city", value: (r: any) => r._city, example: "South West Delhi" }, { header: "state", value: (r: any) => r._state, example: "Delhi" }, { header: "active", value: (r: any) => (r.active ? "yes" : "no"), example: "yes" },
    ] },
  }),
};
