/** Import specs (CSV/JSON) for every catalog entity. Header names are camelCased by parseCsv, so "short_name", "Short Name" and "shortName" all work. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, isNull, sql } from "drizzle-orm";
import { B, L, N, S, defined, issues, makeImportHandler, type Parsed } from "./importer";
import {
  areaCreate, cityCreate, collegeCreate, courseCreate, departmentCreate, examCreate, pincodeCreate, saveCollegeExams, saveProgrammes, stateCreate, syncCollegeGeo, uniqueSlug,
  type ProgrammeInput,
} from "./registry-catalog";
import { slugify } from "./util";
import { areas, cities, colleges, courses, departments, exams, pincodes, states } from "@/server/db/schema";
import { db } from "@/server/db";
import { topOf, withTop } from "@/components/admin/catalog/top";

const lc = (s: string | undefined | null) => (s ?? "").trim().toLowerCase();
const fail = (msg: string): never => { throw new Error(msg); };

// ------------------------------------------------------------------ geo lookups
type StateRow = { id: string; name: string; code: string | null; slug: string };
type CityRow = { id: string; name: string; slug: string; stateId: string; aliases: string[] };
type Geo = { states: StateRow[]; cities: CityRow[] };
const loadGeo = async (): Promise<Geo> => ({
  states: await db.select({ id: states.id, name: states.name, code: states.code, slug: states.slug }).from(states).where(isNull(states.deletedAt)),
  cities: await db.select({ id: cities.id, name: cities.name, slug: cities.slug, stateId: cities.stateId, aliases: cities.aliases }).from(cities).where(isNull(cities.deletedAt)),
});
const findState = (g: Geo, v: string | undefined) => (v ? g.states.find((s) => lc(s.name) === lc(v) || lc(s.code) === lc(v) || s.slug === slugify(v)) : undefined);
const findCity = (g: Geo, v: string | undefined, stateId?: string) => {
  if (!v) return undefined;
  const m = g.cities.filter((c) => lc(c.name) === lc(v) || c.slug === slugify(v) || c.aliases.some((a) => lc(a) === lc(v)));
  return m.find((c) => c.stateId === stateId) ?? m[0];
};

// ------------------------------------------------------------------ states / cities / areas / pincodes
export const importStates = makeImportHandler<Geo>({
  feature: "colleges", entity: "state", tag: "geo", context: loadGeo,
  parse: (r) => {
    const v = stateCreate.safeParse(defined({ name: S(r.name), code: S(r.code)?.toUpperCase(), slug: S(r.slug), kind: S(r.kind)?.toLowerCase(), active: B(r.active) }));
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    return { key: slugify(d.slug || d.name), label: d.name, data: d };
  },
  find: async (p) => (await db.select({ id: states.id }).from(states).where(eq(states.slug, p.key)).limit(1))[0]?.id,
  create: async (tx, p) => { await tx.insert(states).values({ ...p.data, slug: p.key }); },
  update: async (tx, id, p) => { const { slug, ...rest } = p.data; void slug; await tx.update(states).set({ ...rest, deletedAt: null }).where(eq(states.id, id)); },
});

export const importCities = makeImportHandler<Geo>({
  feature: "colleges", entity: "city", tag: "geo", context: loadGeo, max: 5000,
  parse: (r, g) => {
    const st = findState(g, S(r.state)) ?? fail(`State "${S(r.state) ?? ""}" not found. Add it under Locations > States first.`);
    const v = cityCreate.safeParse(defined({ stateId: st.id, name: S(r.name), slug: S(r.slug), kind: S(r.kind)?.toLowerCase(), region: S(r.region)?.toLowerCase(), aliases: L(r.aliases), latitude: N(r.latitude), longitude: N(r.longitude), active: B(r.active) }));
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    return { key: `${st.id}|${slugify(d.slug || d.name)}`, label: `${d.name} (${st.name})`, data: { ...d, slug: slugify(d.slug || d.name) } };
  },
  find: async (p) => (await db.select({ id: cities.id }).from(cities).where(and(eq(cities.stateId, p.data.stateId), eq(cities.slug, p.data.slug))).limit(1))[0]?.id,
  create: async (tx, p) => { await tx.insert(cities).values(p.data); },
  update: async (tx, id, p) => { const { slug, stateId, ...rest } = p.data; void slug; void stateId; await tx.update(cities).set({ ...rest, deletedAt: null }).where(eq(cities.id, id)); },
});

export const importAreas = makeImportHandler<Geo>({
  feature: "colleges", entity: "area", tag: "geo", context: loadGeo, max: 5000,
  parse: async (r, g) => {
    const st = S(r.state) ? findState(g, S(r.state)) : undefined;
    const ct = findCity(g, S(r.city), st?.id) ?? fail(`City "${S(r.city) ?? ""}" not found. Add it under Locations > Cities first.`);
    const v = areaCreate.safeParse(defined({ cityId: ct.id, name: S(r.name), slug: S(r.slug), active: B(r.active) }));
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    const warnings: string[] = [];
    let pincodeId: string | undefined;
    if (S(r.pincode)) {
      const [p] = await db.select({ id: pincodes.id }).from(pincodes).where(eq(pincodes.pincode, S(r.pincode)!)).limit(1);
      if (p) pincodeId = p.id; else warnings.push(`Pincode ${S(r.pincode)} not found (area saved without it)`);
    }
    return { key: `${ct.id}|${slugify(d.slug || d.name)}`, label: `${d.name} (${ct.name})`, data: defined({ ...d, slug: slugify(d.slug || d.name), pincodeId }), warnings };
  },
  find: async (p) => (await db.select({ id: areas.id }).from(areas).where(and(eq(areas.cityId, p.data.cityId), eq(areas.slug, p.data.slug))).limit(1))[0]?.id,
  create: async (tx, p) => { await tx.insert(areas).values(p.data); },
  update: async (tx, id, p) => { const { slug, cityId, ...rest } = p.data; void slug; void cityId; await tx.update(areas).set({ ...rest, deletedAt: null }).where(eq(areas.id, id)); },
});

export const importPincodes = makeImportHandler<Geo>({
  feature: "colleges", entity: "pincode", tag: "geo", context: loadGeo, max: 5000,
  parse: (r, g) => {
    const st = findState(g, S(r.state)) ?? fail(`State "${S(r.state) ?? ""}" not found. Add it under Locations > States first.`);
    const ct = S(r.city) ? findCity(g, S(r.city), st.id) : undefined;
    const warnings = S(r.city) && !ct ? [`City "${S(r.city)}" not found (pincode saved without a city)`] : [];
    const v = pincodeCreate.safeParse(defined({ pincode: S(r.pincode), officeName: S(r.officeName), officeType: S(r.officeType), deliveryStatus: S(r.deliveryStatus), division: S(r.division), circle: S(r.circle), district: S(r.district), stateId: st.id, cityId: ct?.id, active: B(r.active) }));
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    return { key: `${d.pincode}|${lc(d.officeName)}`, label: `${d.pincode} ${d.officeName}`, data: d, warnings };
  },
  find: async (p) => (await db.select({ id: pincodes.id }).from(pincodes).where(and(eq(pincodes.pincode, p.data.pincode), eq(pincodes.officeName, p.data.officeName))).limit(1))[0]?.id,
  create: async (tx, p) => { await tx.insert(pincodes).values(p.data); },
  update: async (tx, id, p) => { const { pincode, officeName, ...rest } = p.data; void pincode; void officeName; await tx.update(pincodes).set(rest).where(eq(pincodes.id, id)); },
});

// ------------------------------------------------------------------ departments / courses / exams
export const importDepartments = makeImportHandler<undefined>({
  feature: "colleges", entity: "department", tag: "courses",
  parse: (r) => {
    const v = departmentCreate.safeParse(defined({ title: S(r.title) ?? S(r.name), slug: S(r.slug), blurb: S(r.blurb), eligibility: S(r.eligibility), sortOrder: N(r.sortOrder), active: B(r.active) }));
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    return { key: slugify(d.slug || d.title), label: d.title, data: d };
  },
  find: async (p) => (await db.select({ id: departments.id }).from(departments).where(eq(departments.slug, p.key)).limit(1))[0]?.id,
  create: async (tx, p) => { await tx.insert(departments).values({ ...p.data, slug: p.key }); },
  update: async (tx, id, p) => { const { slug, ...rest } = p.data; void slug; await tx.update(departments).set({ ...rest, deletedAt: null }).where(eq(departments.id, id)); },
});

type CourseCtx = { depts: { id: string; title: string; slug: string }[] };
export const importCourses = makeImportHandler<CourseCtx>({
  feature: "colleges", entity: "course", tag: "courses",
  context: async () => ({ depts: await db.select({ id: departments.id, title: departments.title, slug: departments.slug }).from(departments).where(isNull(departments.deletedAt)) }),
  parse: (r, c) => {
    const dn = S(r.department);
    const dept = dn ? c.depts.find((d) => lc(d.title) === lc(dn) || d.slug === slugify(dn)) ?? fail(`Department "${dn}" not found. Add it under Courses > Departments first.`) : undefined;
    const v = courseCreate.safeParse(defined({
      name: S(r.name), slug: S(r.slug), shortName: S(r.shortName), level: S(r.level) ?? "UG", departmentId: dept?.id, stream: S(r.stream), durationText: S(r.duration) ?? S(r.durationText),
      ipuProgrammeCode: S(r.ipuProgrammeCode) ?? S(r.code), shortDescription: S(r.shortDescription), eligibility: S(r.eligibility), aliases: L(r.aliases), isTop: B(r.top), topOrder: N(r.topOrder),
      active: B(r.active), sortOrder: N(r.sortOrder),
    }));
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    return { key: `${dept?.id ?? "-"}|${lc(d.name)}`, label: d.name + (dept ? ` (${dept.title})` : ""), data: d };
  },
  find: async (p) => {
    const dep = p.data.departmentId;
    const [row] = await db.select({ id: courses.id }).from(courses).where(and(dep ? eq(courses.departmentId, dep) : isNull(courses.departmentId), sql`lower(${courses.name}) = ${lc(p.data.name)}`)).limit(1);
    return row?.id;
  },
  create: async (tx, p) => {
    const { isTop, topOrder, ...rest } = p.data;
    const aliases = withTop(rest.aliases ?? [], !!isTop, topOrder ?? 0);
    await tx.insert(courses).values({ ...rest, aliases, slug: await uniqueSlug(courses, courses.slug, rest.slug || rest.name, undefined, undefined, tx) });
  },
  update: async (tx, id, p) => {
    const { isTop, topOrder, slug, ...rest } = p.data; void slug;
    const [cur] = await tx.select({ aliases: courses.aliases }).from(courses).where(eq(courses.id, id)).limit(1);
    const t = topOf(cur?.aliases);
    const patch: any = { ...rest, deletedAt: null };
    if (isTop !== undefined || topOrder !== undefined || rest.aliases !== undefined) patch.aliases = withTop(rest.aliases ?? (cur?.aliases ?? []), isTop ?? t.isTop, topOrder ?? t.order);
    await tx.update(courses).set(patch).where(eq(courses.id, id));
  },
});

export const importExams = makeImportHandler<undefined>({
  feature: "colleges", entity: "exam", tag: "exams",
  parse: (r) => {
    const v = examCreate.safeParse(defined({
      name: S(r.name), slug: S(r.slug), fullName: S(r.fullName), examGroup: S(r.examGroup), conductingBody: S(r.conductingBody), level: S(r.level), mode: S(r.mode), short: S(r.short), about: S(r.about),
      usedFor: L(r.usedFor), eligibility: L(r.eligibility), documents: L(r.documents), pattern: L(r.pattern), website: S(r.website), verify: L(r.datesAndNotices) ?? L(r.verify), related: L(r.related),
      published: B(r.published), sortOrder: N(r.sortOrder),
    }));
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    return { key: slugify(d.slug || d.name), label: d.name, data: d };
  },
  find: async (p) => (await db.select({ id: exams.id }).from(exams).where(eq(exams.slug, p.key)).limit(1))[0]?.id,
  create: async (tx, p) => { const { courseIds, collegeIds, ...rest } = p.data; void courseIds; void collegeIds; await tx.insert(exams).values({ ...rest, slug: p.key }); },
  update: async (tx, id, p) => { const { courseIds, collegeIds, slug, ...rest } = p.data; void courseIds; void collegeIds; void slug; await tx.update(exams).set(rest).where(eq(exams.id, id)); },
});

// ------------------------------------------------------------------ colleges
type CollegeCtx = {
  geo: Geo;
  courses: { id: string; name: string; slug: string | null; shortName: string | null; aliases: string[]; code: string | null; level: string; durationText: string | null; departmentId: string | null }[];
  depts: Map<string, string>;
  exams: { id: string; slug: string; name: string }[];
};

const CATEGORY: Record<string, string> = { ipu: "ipu", "ipu-affiliated": "ipu", ncr: "ncr-private", "ncr-private": "ncr-private", private: "ncr-private", deemed: "deemed", "deemed-university": "deemed" };

export const importColleges = makeImportHandler<CollegeCtx>({
  feature: "colleges", entity: "college", tag: "colleges", max: 1000,
  context: async () => ({
    geo: await loadGeo(),
    courses: (await db.select().from(courses).where(isNull(courses.deletedAt))).map((c) => ({ id: c.id, name: c.name, slug: c.slug, shortName: c.shortName, aliases: c.aliases, code: c.ipuProgrammeCode, level: c.level, durationText: c.durationText, departmentId: c.departmentId })),
    depts: new Map((await db.select({ id: departments.id, title: departments.title }).from(departments)).map((d) => [d.id, d.title])),
    exams: await db.select({ id: exams.id, slug: exams.slug, name: exams.name }).from(exams),
  }),
  parse: async (r, c) => {
    const w: string[] = [];
    let stateId: string | undefined, cityId: string | undefined, areaId: string | undefined, pincodeId: string | undefined;
    const pin = S(r.pincode);
    if (pin) {
      const [pr] = await db.select().from(pincodes).where(eq(pincodes.pincode, pin)).limit(1);
      if (pr) { pincodeId = pr.id; cityId = pr.cityId ?? undefined; stateId = pr.stateId; } else w.push(`Pincode ${pin} is not in the pincode list (kept as text only)`);
    }
    const st = findState(c.geo, S(r.state));
    if (S(r.state) && !st) w.push(`State "${S(r.state)}" not found (kept as text only)`);
    if (st) stateId = st.id;
    const ct = findCity(c.geo, S(r.city), stateId);
    if (S(r.city) && !ct) w.push(`City "${S(r.city)}" not found (kept as text only)`);
    if (ct) { cityId = ct.id; stateId = stateId ?? ct.stateId; }
    if (cityId && S(r.area)) {
      const [a] = await db.select({ id: areas.id }).from(areas).where(and(eq(areas.cityId, cityId), sql`lower(${areas.name}) = ${lc(S(r.area))}`)).limit(1);
      if (a) areaId = a.id; else w.push(`Area "${S(r.area)}" not found in that city (add it under Locations > Areas)`);
    }
    const cat = S(r.category) ? CATEGORY[lc(S(r.category)).replace(/\s+/g, "-")] : undefined;
    if (S(r.category) && !cat) fail(`Unknown category "${S(r.category)}". Use ipu, ncr-private or deemed.`);

    const progs: ProgrammeInput[] = [];
    for (const token of (S(r.programmes) ?? "").split(";").map((t) => t.trim()).filter(Boolean)) {
      const [nameRaw, level, duration, seats, fee] = token.split(":").map((x) => x.trim());
      const isCode = /^\d{2,5}$/.test(nameRaw);
      const matches = c.courses.filter((k) => (isCode ? k.code === nameRaw : lc(k.name) === lc(nameRaw) || lc(k.shortName) === lc(nameRaw) || k.slug === slugify(nameRaw) || k.aliases.some((a) => lc(a) === lc(nameRaw))));
      const k = matches[0];
      if (!k) w.push(`Programme "${nameRaw}" is not in the course catalog (saved as plain text, add the course to link it)`);
      else if (matches.length > 1) w.push(`Programme "${nameRaw}" matches ${matches.length} courses; linked to "${k.name}"`);
      const feeN = fee ? Number(fee.replace(/,/g, "")) : NaN;
      progs.push({
        courseId: k?.id ?? null, name: k && isCode ? k.name : nameRaw, dept: (k?.departmentId && c.depts.get(k.departmentId)) || "General", level: level || k?.level || "UG",
        duration: duration || k?.durationText || null, seats: seats && !Number.isNaN(Number(seats)) ? Number(seats) : null, annualFeePaise: Number.isNaN(feeN) ? null : Math.round(feeN * 100),
      });
    }
    const exs: { examId: string }[] = [];
    for (const slug of L(r.exams) ?? []) {
      const e = c.exams.find((x) => x.slug === slugify(slug) || lc(x.name) === lc(slug));
      if (e) exs.push({ examId: e.id }); else w.push(`Exam "${slug}" not found (skipped)`);
    }
    const input = defined({
      name: S(r.name), shortName: S(r.shortName), slug: S(r.slug), category: cat, ownership: S(r.ownership), established: S(r.established), affiliation: S(r.affiliation), approvals: L(r.approvals), ipuCode: S(r.ipuCode),
      state: st?.name ?? S(r.state), city: ct?.name ?? S(r.city), stateId, cityId, areaId, pincodeId, pincode: pin && /^\d{6}$/.test(pin) ? pin : undefined, address: S(r.address), latitude: N(r.latitude), longitude: N(r.longitude),
      website: S(r.website), approxFeeText: S(r.approxFeeText), approxFeeSourceUrl: S(r.approxFeeSourceUrl), sources: L(r.sources), about: S(r.about), highlights: L(r.highlights), contactPhone: S(r.contactPhone), contactEmail: S(r.contactEmail),
      verified: B(r.verified), featured: B(r.featured), hidden: B(r.hidden), sortOrder: N(r.sortOrder), fetchedAt: S(r.fetchedAt), programmes: S(r.programmes) !== undefined ? progs : undefined, exams: S(r.exams) !== undefined ? exs : undefined,
    });
    const v = collegeCreate.partial().required({ name: true }).safeParse(input);
    if (!v.success) fail(issues(v.error));
    const d = v.data!;
    const slug = slugify(d.slug || d.name);
    return { key: slug, label: d.name, data: { ...d, slug }, warnings: w } satisfies Parsed;
  },
  find: async (p) => {
    const [bySlug] = await db.select({ id: colleges.id }).from(colleges).where(eq(colleges.slug, p.data.slug)).limit(1);
    if (bySlug) return bySlug.id;
    if (p.data.ipuCode) return (await db.select({ id: colleges.id }).from(colleges).where(and(eq(colleges.ipuCode, p.data.ipuCode), isNull(colleges.deletedAt))).limit(1))[0]?.id;
    return undefined;
  },
  create: async (tx, p) => {
    const { programmes, exams: exs, ...rest } = p.data;
    if (!rest.category) throw new Error(`${p.label}: "category" is required for a new college (ipu, ncr-private or deemed)`);
    const [row] = await tx.insert(colleges).values(rest).returning();
    if (programmes) await saveProgrammes(tx, row.id, programmes);
    if (exs) await saveCollegeExams(tx, row.id, exs);
    await syncCollegeGeo(tx, row, p.data);
  },
  update: async (tx, id, p) => {
    const { programmes, exams: exs, slug, ...rest } = p.data; void slug;
    const [row] = await tx.update(colleges).set({ ...rest, deletedAt: null }).where(eq(colleges.id, id)).returning();
    if (programmes) await saveProgrammes(tx, id, programmes);
    if (exs) await saveCollegeExams(tx, id, exs);
    await syncCollegeGeo(tx, row, p.data);
  },
});

export const IMPORTERS = { colleges: importColleges, departments: importDepartments, courses: importCourses, exams: importExams, states: importStates, cities: importCities, areas: importAreas, pincodes: importPincodes } as const;
