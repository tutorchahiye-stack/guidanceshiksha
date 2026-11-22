/**
 * npm run: tsx scripts/smoke-admin-catalog.ts
 * Admin catalog API smoke test on an in-memory PGlite DB (handlers called directly with `new Request(...)`):
 * geo (states/cities/areas/pincodes + lookup + CSV import), departments/courses (top flag, merge, import/export),
 * exams (links), colleges (programmes, exams, geo sync, filters, bulk, CSV export + dry-run import), posts (rich blocks, SEO, scheduling), notices (IPU read-only), RBAC.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-catalog-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";

let passed = 0;
const failures: string[] = [];
function ok(cond: unknown, name: string): void {
  if (cond) { passed++; console.log(`  ok   ${name}`); } else { failures.push(name); console.log(`  FAIL ${name}`); }
}

type Handler = (req: any, ctx: { params: Promise<Record<string, string | string[]>> }) => Promise<Response>;
type Res = { status: number; body: any; res: Response };

async function main() {
  const { runMigrations, closeDb } = await import("../src/server/db/client");
  const { seed } = await import("./seed");
  const { NextRequest } = await import("next/server");
  await runMigrations();
  await seed();
  const { clearSiteCache } = await import("../src/server/services/sites");
  clearSiteCache();

  const base = "http://localhost:3000";
  async function call(h: Handler, method: string, url: string, o: { body?: unknown; cookie?: string; params?: Record<string, string | string[]> } = {}): Promise<Res> {
    const headers: Record<string, string> = { host: "localhost:3000", origin: base };
    if (o.cookie) headers.cookie = o.cookie;
    let body: any;
    if (o.body !== undefined) { body = JSON.stringify(o.body); headers["content-type"] = "application/json"; }
    const res = await h(new NextRequest(base + url, { method, headers, body }), { params: Promise.resolve(o.params ?? {}) });
    const ct = res.headers.get("content-type") ?? "";
    const clone = res.clone();
    const parsed = ct.includes("application/json") ? await clone.json() : await clone.text();
    return { status: res.status, body: parsed, res };
  }
  const R = (p: string) => import(`../src/app/api/admin/${p}/route`) as Promise<Record<string, Handler>>;
  const cookieOf = (r: Res) => (r.res.headers.get("set-cookie") ?? "").split(";")[0];

  const login = (await R("auth/login")).POST;
  const li = await call(login, "POST", "/api/admin/auth/login", { body: { email: "root@example.com", password: "Sm0ke-Test-Pass" } });
  const cookie = cookieOf(li);
  ok(li.status === 200, "login as super admin");
  const A = { cookie };

  // ---------------------------------------------------------------- geo
  console.log("geo");
  const geoE = await R("geo/[entity]");
  const geoId = await R("geo/[entity]/[id]");
  const geoBulk = await R("geo/[entity]/bulk");
  const geoImp = await R("geo/[entity]/import");
  const geoExp = await R("geo/[entity]/export");
  const st = await call(geoE.POST, "POST", "/api/admin/geo/states", { ...A, params: { entity: "states" }, body: { name: "Testland", code: "TL", kind: "state" } });
  ok(st.status === 201 && st.body.data.slug === "testland", "create state (slug auto)");
  const stDupe = await call(geoE.POST, "POST", "/api/admin/geo/states", { ...A, params: { entity: "states" }, body: { name: "Testland 2", code: "TL" } });
  ok(stDupe.status === 409, "duplicate state code -> 409");
  const stateId = st.body.data.id as string;
  const ct = await call(geoE.POST, "POST", "/api/admin/geo/cities", { ...A, params: { entity: "cities" }, body: { stateId, name: "Test City", region: "ncr", aliases: ["Testcity"] } });
  ok(ct.status === 201 && ct.body.data.slug === "test-city", "create city");
  const cityId = ct.body.data.id as string;
  const pc = await call(geoE.POST, "POST", "/api/admin/geo/pincodes", { ...A, params: { entity: "pincodes" }, body: { pincode: "123456", officeName: "Test Colony S.O", stateId, cityId, district: "Test City" } });
  ok(pc.status === 201, "create pincode");
  ok((await call(geoE.POST, "POST", "/api/admin/geo/pincodes", { ...A, params: { entity: "pincodes" }, body: { pincode: "12345", officeName: "x", stateId } })).status === 400, "pincode must be 6 digits");
  const pincodeId = pc.body.data.id as string;
  const ar = await call(geoE.POST, "POST", "/api/admin/geo/areas", { ...A, params: { entity: "areas" }, body: { cityId, name: "Test Colony", pincodeId } });
  ok(ar.status === 201 && ar.body.data.slug === "test-colony", "create area");
  const areaId = ar.body.data.id as string;
  const look = await call((await R("geo/lookup")).GET, "GET", "/api/admin/geo/lookup?pincode=123456", A);
  ok(look.status === 200 && look.body.data.found && look.body.data.suggestion.cityId === cityId && look.body.data.areas.length === 1, "pincode lookup suggests city/state/area");
  ok((await call((await R("geo/lookup")).GET, "GET", "/api/admin/geo/lookup?pincode=999999", A)).body.data.found === false, "lookup unknown pincode -> found:false");
  const opts = await call((await R("geo/options")).GET, "GET", `/api/admin/geo/options?cityId=${cityId}`, A);
  ok(opts.body.data.states.some((s: any) => s.id === stateId) && opts.body.data.cities.some((c: any) => c.id === cityId) && opts.body.data.areas.length === 1, "geo options: states, cities, areas of a city");
  const csvCities = "state,name,region,aliases\nTestland,Second City,ncr,SC|Second\nTestland,Test City,ncr,\nNowhere,Bad,other,\n";
  const dry = await call(geoImp.POST, "POST", "/api/admin/geo/cities/import", { ...A, params: { entity: "cities" }, body: { format: "csv", data: csvCities, dryRun: true } });
  ok(dry.status === 200 && dry.body.data.created === 1 && dry.body.data.skipped === 1 && dry.body.data.errors.length === 1 && dry.body.data.errors[0].row === 3, "cities import dry-run: 1 create, 1 skip, 1 error with row number");
  const afterDry = await call(geoE.GET, "GET", "/api/admin/geo/cities?q=second", { ...A, params: { entity: "cities" } });
  ok(afterDry.body.meta.total === 0, "dry-run wrote nothing");
  const real = await call(geoImp.POST, "POST", "/api/admin/geo/cities/import", { ...A, params: { entity: "cities" }, body: { format: "csv", data: csvCities } });
  ok(real.body.data.created === 1, "cities import creates");
  const pinImp = await call(geoImp.POST, "POST", "/api/admin/geo/pincodes/import", { ...A, params: { entity: "pincodes" }, body: { format: "csv", data: "pincode,office_name,city,state\n123457,Another Colony S.O,Test City,Testland\n12,bad,Test City,Testland\n" } });
  ok(pinImp.body.data.created === 1 && pinImp.body.data.errors.length === 1, "pincodes import (1 ok, 1 bad pin)");
  const ex = await call(geoExp.GET, "GET", "/api/admin/geo/cities/export", { ...A, params: { entity: "cities" } });
  ok(ex.status === 200 && /text\/csv/.test(ex.res.headers.get("content-type") ?? "") && /Second City/.test(ex.body), "cities CSV export");
  const tpl = await call(geoExp.GET, "GET", "/api/admin/geo/cities/export?template=1", { ...A, params: { entity: "cities" } });
  ok(/state,name,slug/.test(tpl.body), "CSV template has headings");
  const stList = await call(geoE.GET, "GET", `/api/admin/geo/cities?stateId=${stateId}&region=ncr&sort=name&order=asc`, { ...A, params: { entity: "cities" } });
  ok(stList.body.meta.total === 2, "cities filter by state + region");
  const bulkOff = await call(geoBulk.POST, "POST", "/api/admin/geo/areas/bulk", { ...A, params: { entity: "areas" }, body: { ids: [areaId], action: "update", patch: { active: false } } });
  ok(bulkOff.body.data.affected === 1, "bulk deactivate areas");
  await call(geoBulk.POST, "POST", "/api/admin/geo/areas/bulk", { ...A, params: { entity: "areas" }, body: { ids: [areaId], action: "update", patch: { active: true } } });

  // ---------------------------------------------------------------- departments / courses
  console.log("courses");
  const cE = await R("courses/[entity]");
  const cId = await R("courses/[entity]/[id]");
  const cImp = await R("courses/[entity]/import");
  const dp = await call(cE.POST, "POST", "/api/admin/courses/departments", { ...A, params: { entity: "departments" }, body: { title: "Smoke Engineering", eligibility: "10+2 PCM" } });
  ok(dp.status === 201 && dp.body.data.slug === "smoke-engineering", "create department");
  const deptId = dp.body.data.id as string;
  const c1 = await call(cE.POST, "POST", "/api/admin/courses/courses", { ...A, params: { entity: "courses" }, body: { name: "B.Tech Smoke CSE", level: "UG", departmentId: deptId, durationText: "4 years", ipuProgrammeCode: "901", isTop: true, topOrder: 2, aliases: ["BTech Smoke"] } });
  ok(c1.status === 201 && c1.body.data.aliases.includes("@top:2") && c1.body.data.aliases.includes("BTech Smoke"), "create course with top flag (stored as alias tag)");
  const c1id = c1.body.data.id as string;
  const g1 = await call(cId.GET, "GET", `/api/admin/courses/courses/${c1id}`, { ...A, params: { entity: "courses", id: c1id } });
  ok(g1.body.data.isTop === true && g1.body.data.order === 2 && g1.body.data.aliasList.length === 1, "GET course exposes isTop/order/aliasList");
  const up1 = await call(cId.PATCH, "PATCH", `/api/admin/courses/courses/${c1id}`, { ...A, params: { entity: "courses", id: c1id }, body: { isTop: false } });
  ok(!up1.body.data.aliases.some((a: string) => a.startsWith("@top")) && up1.body.data.aliases.includes("BTech Smoke"), "unset top flag keeps real aliases");
  await call(cId.PATCH, "PATCH", `/api/admin/courses/courses/${c1id}`, { ...A, params: { entity: "courses", id: c1id }, body: { isTop: true, topOrder: 1 } });
  const topList = await call(cE.GET, "GET", "/api/admin/courses/courses?top=true", { ...A, params: { entity: "courses" } });
  ok(topList.body.meta.total === 1, "filter top courses");
  const c2 = await call(cE.POST, "POST", "/api/admin/courses/courses", { ...A, params: { entity: "courses" }, body: { name: "B.Tech Smoke CSE (dup)", level: "UG", departmentId: deptId } });
  ok(c2.status === 201, "create duplicate course");
  const csvCourses = "name,level,department,duration,code,top\nBBA Smoke,UG,Smoke Engineering,3 years,902,no\nMBA Smoke,PG,Missing Dept,2 years,903,\nBad,,Smoke Engineering,,,\n";
  const cdry = await call(cImp.POST, "POST", "/api/admin/courses/courses/import", { ...A, params: { entity: "courses" }, body: { format: "csv", data: csvCourses, dryRun: true } });
  ok(cdry.body.data.created === 2 && cdry.body.data.errors.length === 1 && /Missing Dept/.test(cdry.body.data.errors[0].message), "courses import dry-run reports unknown department");
  const creal = await call(cImp.POST, "POST", "/api/admin/courses/courses/import", { ...A, params: { entity: "courses" }, body: { format: "csv", data: csvCourses } });
  ok(creal.body.data.created === 2 || creal.body.data.created === 1, "courses import runs");
  const cexp = await call((await R("courses/[entity]/export")).GET, "GET", "/api/admin/courses/courses/export", { ...A, params: { entity: "courses" } });
  ok(/BBA Smoke/.test(cexp.body) && /Smoke Engineering/.test(cexp.body), "courses CSV export has department name");
  const opt = await call((await R("courses/options")).GET, "GET", "/api/admin/courses/options", A);
  ok(opt.body.data.courses.some((c: any) => c.id === c1id) && opt.body.data.departments.some((d: any) => d.id === deptId), "course options");

  // ---------------------------------------------------------------- exams
  console.log("exams");
  const eR = await R("exams");
  const eId = await R("exams/[id]");
  const ex1 = await call(eR.POST, "POST", "/api/admin/exams", { ...A, body: { name: "Smoke Test Exam", conductingBody: "NTA", website: "https://example.org", about: "About", verify: ["Registration: Jan"], courseIds: [c1id], published: true } });
  ok(ex1.status === 201 && ex1.body.data.slug === "smoke-test-exam" && ex1.body.data.courses.length === 1, "create exam linked to a course");
  ok((await call(eR.POST, "POST", "/api/admin/exams", { ...A, body: { name: "Bad Site", website: "example.org" } })).status === 400, "exam website must be a full URL");
  const examId = ex1.body.data.id as string;

  // ---------------------------------------------------------------- colleges
  console.log("colleges");
  const colR = await R("colleges");
  const colId = await R("colleges/[id]");
  const col = await call(colR.POST, "POST", "/api/admin/colleges", {
    ...A, body: {
      name: "Smoke Institute of Technology", category: "ipu", ownership: "Private", stateId, cityId, areaId, pincodeId, address: "Plot 1, Test Colony", website: "https://smoke.example.edu",
      approxFeeText: "Rs 1 lakh/yr", approxFeeSourceUrl: "https://smoke.example.edu/fees", ipuCode: "S123", verified: false, sources: ["https://www.ipu.ac.in"],
      programmes: [{ courseId: c1id, name: "B.Tech Smoke CSE", dept: "Smoke Engineering", level: "UG", duration: "4 years", seats: 60, annualFeePaise: 15000000 }, { name: "Plain Programme", dept: "General", level: "UG" }],
      exams: [{ examId, sourceUrl: "https://smoke.example.edu/admission" }],
    },
  });
  ok(col.status === 201 && col.body.data.city === "Test City" && col.body.data.state === "Testland" && col.body.data.pincode === "123456", "college create syncs city/state/pincode text from ids");
  ok(col.body.data.programmes.length === 2 && col.body.data.programmes[0].seats === 60 && col.body.data.exams.length === 1, "college returns programmes + exams");
  const collegeId = col.body.data.id as string;
  ok((await call(colR.POST, "POST", "/api/admin/colleges", { ...A, body: { name: "X", category: "ipu", website: "not a url" } })).status === 400, "college website validated as URL");
  const progs = col.body.data.programmes;
  const upd = await call(colId.PATCH, "PATCH", `/api/admin/colleges/${collegeId}`, { ...A, params: { id: collegeId }, body: { programmes: [{ ...progs[0], seats: 90 }] } });
  ok(upd.status === 200 && upd.body.data.programmes.length === 1 && upd.body.data.programmes[0].seats === 90 && upd.body.data.programmes[0].id === progs[0].id, "update keeps programme id, drops removed one");
  const col2 = await call(colR.POST, "POST", "/api/admin/colleges", { ...A, body: { name: "Smoke Institute of Technology", category: "deemed", hidden: true } });
  ok(col2.status === 201 && col2.body.data.slug === "smoke-institute-of-technology-2", "duplicate name gets a unique slug");
  const lDept = await call(colR.GET, "GET", `/api/admin/colleges?departmentId=${deptId}`, A);
  ok(lDept.body.meta.total === 1 && lDept.body.data[0].id === collegeId, "list filter by department");
  const lExam = await call(colR.GET, "GET", `/api/admin/colleges?examId=${examId}`, A);
  ok(lExam.body.meta.total === 1, "list filter by exam");
  const lCity = await call(colR.GET, "GET", `/api/admin/colleges?cityId=${cityId}&hidden=false&verified=false`, A);
  ok(lCity.body.meta.total === 1, "list filter by city + visibility");
  const lPin = await call(colR.GET, "GET", "/api/admin/colleges?q=123456", A);
  ok(lPin.body.meta.total === 1, "search by pincode");
  const bulk = await call((await R("colleges/bulk")).POST, "POST", "/api/admin/colleges/bulk", { ...A, body: { ids: [collegeId, col2.body.data.id], action: "update", patch: { verified: true, featured: true } } });
  ok(bulk.body.data.affected === 2, "bulk verify + feature");
  const cexp2 = await call((await R("colleges/export")).GET, "GET", "/api/admin/colleges/export", A);
  ok(/Smoke Institute of Technology/.test(cexp2.body) && /B\.Tech Smoke CSE:UG:4 years:90/.test(cexp2.body) && /smoke-test-exam/.test(cexp2.body) && /Test Colony/.test(cexp2.body), "colleges CSV export includes programmes, exams, area");
  const imp = (await R("colleges/import")).POST;
  const csv = `name,category,state,city,area,pincode,website,programmes,exams,verified
Imported College One,ipu,Testland,Test City,Test Colony,123456,https://one.example.edu,"901:UG:4 years:30:120000; Brand New Prog:PG",smoke-test-exam,yes
Imported College Two,weird,,,,,,,,
Smoke Institute of Technology,ipu,,,,,,,,
`;
  const cd = await call(imp, "POST", "/api/admin/colleges/import", { ...A, body: { format: "csv", data: csv, dryRun: true } });
  ok(cd.body.data.created === 1 && cd.body.data.skipped === 1 && cd.body.data.errors.length === 1 && cd.body.data.errors[0].row === 2 && cd.body.data.warnings.some((w: any) => /Brand New Prog/.test(w.message)), "colleges import dry-run: create/skip/error rows + warnings");
  const cr = await call(imp, "POST", "/api/admin/colleges/import", { ...A, body: { format: "csv", data: csv } });
  ok(cr.body.data.created === 1, "colleges import writes");
  const imported = await call(colR.GET, "GET", "/api/admin/colleges?q=Imported College One", A);
  const impRow = imported.body.data[0];
  const impFull = await call(colId.GET, "GET", `/api/admin/colleges/${impRow.id}`, { ...A, params: { id: impRow.id } });
  ok(impFull.body.data.cityId === cityId && impFull.body.data.areaId === areaId && impFull.body.data.programmes.length === 2 && impFull.body.data.programmes[0].courseId !== null && impFull.body.data.exams.length === 1 && impFull.body.data.verified === true, "imported college resolved geo, course (by IPU code) and exam");
  const upMode = await call(imp, "POST", "/api/admin/colleges/import", { ...A, body: { format: "csv", mode: "update", data: "name,approx_fee_text\nImported College One,Rs 2 lakh\n" } });
  const chk = await call(colId.GET, "GET", `/api/admin/colleges/${impRow.id}`, { ...A, params: { id: impRow.id } });
  ok(upMode.body.data.updated === 1 && chk.body.data.approxFeeText === "Rs 2 lakh" && chk.body.data.programmes.length === 2, "import mode=update changes only provided columns");

  // ---------------------------------------------------------------- merge courses
  console.log("merge");
  const m = (await R("courses/merge")).POST;
  const c2id = c2.body.data.id as string;
  await call(colId.PATCH, "PATCH", `/api/admin/colleges/${col2.body.data.id}`, { ...A, params: { id: col2.body.data.id }, body: { programmes: [{ courseId: c2id, name: "B.Tech Smoke CSE (dup)", dept: "Smoke Engineering", level: "UG" }] } });
  await call(eId.PATCH, "PATCH", `/api/admin/exams/${examId}`, { ...A, params: { id: examId }, body: { courseIds: [c1id, c2id] } });
  const mdry = await call(m, "POST", "/api/admin/courses/merge", { ...A, body: { keepId: c1id, mergeIds: [c2id], dryRun: true } });
  ok(mdry.body.data.programmesMoved === 1 && mdry.body.data.dryRun === true, "merge dry-run reports impact");
  const mreal = await call(m, "POST", "/api/admin/courses/merge", { ...A, body: { keepId: c1id, mergeIds: [c2id] } });
  ok(mreal.status === 200 && mreal.body.data.programmesMoved === 1, "merge courses");
  const after = await call(cId.GET, "GET", `/api/admin/courses/courses/${c1id}`, { ...A, params: { entity: "courses", id: c1id } });
  ok(after.body.data.aliasList.includes("B.Tech Smoke CSE (dup)"), "merged name kept as alias");
  ok((await call(cId.GET, "GET", `/api/admin/courses/courses/${c2id}`, { ...A, params: { entity: "courses", id: c2id } })).status === 404, "merged course is gone");
  const exAfter = await call(eId.GET, "GET", `/api/admin/exams/${examId}`, { ...A, params: { id: examId } });
  ok(exAfter.body.data.courses.length === 1, "exam link de-duplicated after merge");

  // ---------------------------------------------------------------- delete college (soft)
  const delC = await call(colId.DELETE, "DELETE", `/api/admin/colleges/${col2.body.data.id}`, { ...A, params: { id: col2.body.data.id } });
  ok(delC.status === 200 && (await call(colId.GET, "GET", `/api/admin/colleges/${col2.body.data.id}`, { ...A, params: { id: col2.body.data.id } })).status === 404, "college soft delete");

  // ---------------------------------------------------------------- posts + notices
  console.log("blog");
  const ce = await R("content/[entity]");
  const ceId = await R("content/[entity]/[id]");
  const body = [{ h: "Intro", lvl: 2 }, { p: ["Hello **world** with a [link](https://example.org)"] }, { list: ["a", "b"], ordered: true }, { img: { src: "/x.png", alt: "x" } }, { faq: [{ q: "Q?", a: "A." }] }, { table: { head: ["a", "b"], rows: [["1", "2"]] } }, { p: ["Wise words"], quote: true }];
  const p1 = await call(ce.POST, "POST", "/api/admin/content/posts", { ...A, params: { entity: "posts" }, body: {
    siteKey: "guidance", type: "blog", title: "Smoke Post About IPU Admissions", body, status: "draft", tags: ["ipu", "admissions"], authorName: "Team",
    focusKeyword: "ipu admissions", seoTitle: "IPU admissions guide", seoDescription: "All about it", canonicalUrl: "https://example.org/x", noindex: true, schemaType: "BlogPosting",
  } });
  ok(p1.status === 201 && p1.body.data.slug === "smoke-post-about-ipu-admissions" && p1.body.data.tags.length === 2 && p1.body.data.body.length === 7 && p1.body.data.noindex === true && p1.body.data.focusKeyword === "ipu admissions", "create post with rich blocks + SEO fields");
  ok((await call(ce.POST, "POST", "/api/admin/content/posts", { ...A, params: { entity: "posts" }, body: { siteKey: "guidance", type: "blog", title: "Scheduled w/o date", body: [], status: "scheduled" } })).status === 400, "scheduled post needs a date");
  const ps = await call(ce.POST, "POST", "/api/admin/content/posts", { ...A, params: { entity: "posts" }, body: { siteKey: "guidance", type: "news", title: "Scheduled post", body: [], status: "scheduled", scheduledAt: "2030-01-01T10:00:00Z" } });
  ok(ps.status === 201 && ps.body.data.status === "scheduled", "schedule a post");
  const slugC = await call((await R("blog/slug-check")).GET, "GET", "/api/admin/blog/slug-check?slug=Smoke Post About IPU Admissions&siteKey=guidance", A);
  ok(slugC.body.data.available === false && slugC.body.data.suggestion === "smoke-post-about-ipu-admissions-2", "slug check suggests free slug");
  const pexp = await call((await R("blog/export")).GET, "GET", "/api/admin/blog/export", A);
  ok(/Smoke Post About IPU/.test(pexp.body), "posts CSV export");
  const n1 = await call(ce.POST, "POST", "/api/admin/content/notices", { ...A, params: { entity: "notices" }, body: { siteKey: "guidance", title: "Guidance notice", source: "Guidance", category: "Admission", url: "/x", pinned: true, status: "published" } });
  ok(n1.status === 201, "create Guidance notice");
  const { db } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { eq } = await import("drizzle-orm");
  const [ipuN] = await db.insert(T.notices).values({ title: "IPU auto notice", source: "IPU", url: "https://ipu.ac.in/n", externalId: "ipu-1", status: "published" }).returning();
  const nEdit = await call(ceId.PATCH, "PATCH", `/api/admin/content/notices/${ipuN.id}`, { ...A, params: { entity: "notices", id: ipuN.id }, body: { title: "Hacked", status: "archived", pinned: true } });
  const [ipuAfter] = await db.select().from(T.notices).where(eq(T.notices.id, ipuN.id));
  ok(nEdit.status === 200 && ipuAfter.title === "IPU auto notice" && ipuAfter.status === "archived" && ipuAfter.pinned === true, "auto-fetched IPU notice: only hide/pin can change");

  // ---------------------------------------------------------------- RBAC
  console.log("rbac");
  const users = await R("team/users");
  await call(users.POST, "POST", "/api/admin/team/users", { ...A, body: { email: "viewer@example.com", name: "View Er", password: "Viewer#1234", access: [{ siteKey: "guidance", roleKey: "viewer" }] } });
  const vl = await call(login, "POST", "/api/admin/auth/login", { body: { email: "viewer@example.com", password: "Viewer#1234" } });
  const V = { cookie: cookieOf(vl) };
  ok((await call(colR.POST, "POST", "/api/admin/colleges", { ...V, body: { name: "Nope College", category: "ipu" } })).status === 403, "viewer cannot create colleges");
  ok((await call(imp, "POST", "/api/admin/colleges/import", { ...V, body: { format: "csv", data: "name\nX\n" } })).status === 403, "viewer cannot import");
  ok((await call(geoE.POST, "POST", "/api/admin/geo/states", { ...V, params: { entity: "states" }, body: { name: "Nope" } })).status === 403, "viewer cannot add geo");
  ok((await call(colR.GET, "GET", "/api/admin/colleges", { cookie: "" })).status === 401, "no cookie -> 401");
  ok((await call(geoE.GET, "GET", "/api/admin/geo/nope", { ...A, params: { entity: "nope" } })).status === 404, "unknown geo entity -> 404");

  await closeDb();
}

main()
  .then(() => {
    console.log(`\n${passed} passed, ${failures.length} failed`);
    if (failures.length) { console.log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
    process.exit(0);
  })
  .catch((e) => { console.error(e); process.exit(1); });
