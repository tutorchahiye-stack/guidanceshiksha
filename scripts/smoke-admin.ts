/**
 * npm run: tsx scripts/smoke-admin.ts
 * Admin API smoke test on an in-memory PGlite DB: calls the route handlers directly with `new Request(...)`.
 * login -> me -> RBAC denial for limited roles -> CRUD (lead/notice/banner/...) -> application status + documents ->
 * payments (refund/receipt/export) -> settings -> team/roles -> audit -> dashboard -> upload -> college import.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-admin-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
delete process.env.RAZORPAY_KEY_ID;
delete process.env.SUPABASE_URL;
delete process.env.RESEND_API_KEY;

let passed = 0;
const failures: string[] = [];
function ok(cond: unknown, name: string): void {
  if (cond) { passed++; console.log(`  ok   ${name}`); } else { failures.push(name); console.log(`  FAIL ${name}`); }
}

type Handler = (req: any, ctx: { params: Promise<Record<string, string | string[]>> }) => Promise<Response>;
type Res = { status: number; body: any; res: Response };

async function main() {
  const { runMigrations, db, closeDb } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { seed } = await import("./seed");
  const { and, eq } = await import("drizzle-orm");
  const { NextRequest } = await import("next/server");
  await runMigrations();
  await seed();
  const { clearSiteCache, requireSiteByKey } = await import("../src/server/services/sites");
  clearSiteCache();
  const gs = await requireSiteByKey("guidance");
  const js = await requireSiteByKey("jee");

  const base = "http://localhost:3000";
  async function call(h: Handler, method: string, url: string, o: { body?: unknown; cookie?: string; params?: Record<string, string | string[]>; form?: FormData } = {}): Promise<Res> {
    const headers: Record<string, string> = { host: "localhost:3000", origin: base };
    if (o.cookie) headers.cookie = o.cookie;
    let body: any;
    if (o.form) body = o.form;
    else if (o.body !== undefined) { body = JSON.stringify(o.body); headers["content-type"] = "application/json"; }
    const res = await h(new NextRequest(base + url, { method, headers, body }), { params: Promise.resolve(o.params ?? {}) });
    const ct = res.headers.get("content-type") ?? "";
    const clone = res.clone();
    const parsed = ct.includes("application/json") ? await clone.json() : await clone.text();
    return { status: res.status, body: parsed, res };
  }
  const R = (p: string) => import(`../src/app/api/admin/${p}/route`) as Promise<Record<string, Handler>>;
  const cookieOf = (r: Res) => (r.res.headers.get("set-cookie") ?? "").split(";")[0];

  // ------------------------------------------------------------------ auth
  console.log("auth");
  const login = (await R("auth/login")).POST;
  const me = (await R("auth/me")).GET;
  const logout = (await R("auth/logout")).POST;
  const bad = await call(login, "POST", "/api/admin/auth/login", { body: { email: "root@example.com", password: "wrong-pass-1" } });
  ok(bad.status === 401 && !bad.res.headers.get("set-cookie"), "login: wrong password -> 401, no cookie");
  const li = await call(login, "POST", "/api/admin/auth/login", { body: { email: "ROOT@example.com", password: "Sm0ke-Test-Pass" } });
  const rootCookie = cookieOf(li);
  ok(li.status === 200 && rootCookie.startsWith("admin_session=") && /HttpOnly/i.test(li.res.headers.get("set-cookie") ?? ""), "login: 200 + httpOnly cookie");
  ok(li.body.data.user.isSuperAdmin && li.body.data.sites.length === 3, "login: super admin sees 3 sites");
  ok((await call(me, "GET", "/api/admin/auth/me")).status === 401, "me without cookie -> 401");
  const m = await call(me, "GET", "/api/admin/auth/me", { cookie: rootCookie });
  ok(m.status === 200 && m.body.data.access.guidance.permissions.includes("leads:export") && !!m.body.data.rolePermissions?.counsellor, "me: permissions per site + role matrix for super admin");
  const xo = await call(login, "POST", "/api/admin/auth/login", { body: { email: "root@example.com", password: "Sm0ke-Test-Pass" } });
  ok(xo.status === 200, "login again ok");
  const forgot = await call((await R("auth/forgot")).POST, "POST", "/api/admin/auth/forgot", { body: { email: "root@example.com" } });
  ok(forgot.status === 200 && forgot.body.data.sent === true && /reset-password\?token=/.test(forgot.body.data.devResetUrl ?? ""), "forgot password: link issued (dev echo)");
  const unknown = await call((await R("auth/forgot")).POST, "POST", "/api/admin/auth/forgot", { body: { email: "nobody@example.com" } });
  ok(unknown.status === 200 && unknown.body.data.sent === true && !unknown.body.data.devResetUrl, "forgot password: same answer for unknown e-mail");

  // ------------------------------------------------------------------ team: create limited users
  console.log("team + RBAC");
  const users = await R("team/users");
  const created1 = await call(users.POST, "POST", "/api/admin/team/users", { cookie: rootCookie, body: { email: "Counsel@example.com", name: "Chitra Counsel", password: "Counsel#123", access: [{ siteKey: "guidance", roleKey: "counsellor" }] } });
  ok(created1.status === 201 && created1.body.data.access[0].roleKey === "counsellor", "create counsellor on guidance");
  const created2 = await call(users.POST, "POST", "/api/admin/team/users", { cookie: rootCookie, body: { email: "editor@example.com", name: "Ed Editor", access: [{ siteKey: "jee", roleKey: "content_editor" }] } });
  ok(created2.status === 201 && /reset-password\?token=/.test(created2.body.data.inviteUrl ?? ""), "invite content editor on jee (set-password link)");
  const dupe = await call(users.POST, "POST", "/api/admin/team/users", { cookie: rootCookie, body: { email: "counsel@example.com", name: "Dup", password: "Counsel#123", access: [{ siteKey: "guidance", roleKey: "viewer" }] } });
  ok(dupe.status === 409, "duplicate e-mail -> 409");
  const cl = await call(login, "POST", "/api/admin/auth/login", { body: { email: "counsel@example.com", password: "Counsel#123" } });
  const csCookie = cookieOf(cl);
  ok(cl.status === 200 && cl.body.data.sites.length === 1, "counsellor logs in, 1 site");

  const leadsR = await R("leads");
  const bannersR = await import("../src/app/api/admin/content/[entity]/route") as Record<string, Handler>;
  const paymentsR = await R("payments");
  const denied1 = await call(paymentsR.GET, "GET", "/api/admin/payments", { cookie: csCookie });
  ok(denied1.status === 403 && denied1.body.error.code === "FORBIDDEN", "RBAC: counsellor cannot list payments (403)");
  const denied2 = await call(bannersR.POST, "POST", "/api/admin/content/banners", { cookie: csCookie, params: { entity: "banners" }, body: { siteKey: "guidance", alt: "x", href: "/x", active: true } });
  ok(denied2.status === 403, "RBAC: counsellor cannot create banners (403)");
  const denied3 = await call(leadsR.GET, "GET", "/api/admin/leads?site=jee", { cookie: csCookie });
  ok(denied3.status === 403, "RBAC: counsellor cannot read another site's leads (403)");
  const denied4 = await call((await R("team/users")).GET, "GET", "/api/admin/team/users", { cookie: csCookie });
  ok(denied4.status === 403, "RBAC: counsellor cannot list users (403)");
  const denied5 = await call((await R("leads/export")).GET, "GET", "/api/admin/leads/export", { cookie: csCookie });
  ok(denied5.status === 200, "RBAC: counsellor HAS leads:export (default role) -> 200");
  const denied6 = await call((await R("audit")).GET, "GET", "/api/admin/audit", { cookie: csCookie });
  ok(denied6.status === 403, "RBAC: counsellor cannot read audit log (403)");
  const noAuth = await call(leadsR.GET, "GET", "/api/admin/leads");
  ok(noAuth.status === 401, "RBAC: no cookie -> 401");
  const forged = await call(leadsR.GET, "GET", "/api/admin/leads", { cookie: rootCookie.slice(0, -3) + "abc" });
  ok(forged.status === 401, "RBAC: tampered cookie -> 401");

  // lockout feedback
  for (let i = 0; i < 5; i++) await call(login, "POST", "/api/admin/auth/login", { body: { email: "editor@example.com", password: "nope-nope-1" } });
  const locked = await call(login, "POST", "/api/admin/auth/login", { body: { email: "editor@example.com", password: "nope-nope-1" } });
  ok(locked.status === 429 && /locked/i.test(locked.body.error.message), "lockout: 429 with a 'locked' message after 5 failures");

  // ------------------------------------------------------------------ leads
  console.log("leads");
  const L = await call(leadsR.POST, "POST", "/api/admin/leads", { cookie: csCookie, body: { siteKey: "guidance", name: "Asha Verma", mobile: "98765 43210", city: "Delhi", course: "B.Tech" } });
  ok(L.status === 201 && L.body.data.status === "new" && L.body.data.mobile === "9876543210", "counsellor creates lead (guidance)");
  const L2 = await call(leadsR.POST, "POST", "/api/admin/leads", { cookie: csCookie, body: { siteKey: "guidance", name: "Asha V", mobile: "9876543210", email: "asha@example.com" } });
  ok(L2.body.data.status === "duplicate" && L2.body.data.duplicateOf === L.body.data.id, "duplicate lead detected");
  const crossSite = await call(leadsR.POST, "POST", "/api/admin/leads", { cookie: csCookie, body: { siteKey: "jee", name: "Nope", mobile: "9876543211" } });
  ok(crossSite.status === 403, "counsellor cannot create leads on jee");
  const lid = L.body.data.id as string;
  const leadId = (await R("leads/[id]"));
  const list = await call(leadsR.GET, "GET", "/api/admin/leads?q=asha&status=new", { cookie: csCookie });
  ok(list.status === 200 && list.body.meta.total === 1 && list.body.data[0].siteKey === "guidance", "list: search + status filter + pagination meta");
  const sorted = await call(leadsR.GET, "GET", "/api/admin/leads?sort=name&order=asc&pageSize=1&page=2", { cookie: csCookie });
  ok(sorted.status === 200 && sorted.body.meta.totalPages === 2 && sorted.body.data.length === 1, "list: sort + page 2");
  const root1 = (await call(me, "GET", "/api/admin/auth/me", { cookie: rootCookie })).body.data.user.id as string;
  const assign = await call(leadId.PATCH, "PATCH", `/api/admin/leads/${lid}`, { cookie: rootCookie, params: { id: lid }, body: { status: "contacted", assignedTo: root1 } });
  ok(assign.status === 200 && assign.body.data.status === "contacted" && assign.body.data.assignedTo === root1, "status change + assign to user");
  const det = await call(leadId.GET, "GET", `/api/admin/leads/${lid}`, { cookie: csCookie, params: { id: lid } });
  ok(det.status === 200 && det.body.data.notes.length === 2 && det.body.data.duplicates.length === 1, "detail: activity timeline (status + assign) + duplicates");
  const note = await call((await R("leads/[id]/notes")).POST, "POST", `/api/admin/leads/${lid}/notes`, { cookie: csCookie, params: { id: lid }, body: { body: "Called, will call back", kind: "call", channel: "call" } });
  ok(note.status === 201 && note.body.data.kind === "call", "call note logged");
  const merge = await call((await R("leads/[id]/merge")).POST, "POST", `/api/admin/leads/${lid}/merge`, { cookie: csCookie, params: { id: lid }, body: { mergeIds: [L2.body.data.id] } });
  ok(merge.status === 200 && merge.body.data.merged === 1, "merge duplicate");
  const afterMerge = await call(leadId.GET, "GET", `/api/admin/leads/${lid}`, { cookie: csCookie, params: { id: lid } });
  ok(afterMerge.body.data.email === "asha@example.com", "merge fills missing email from duplicate");
  const bulk = await call((await R("leads/bulk")).POST, "POST", "/api/admin/leads/bulk", { cookie: csCookie, body: { ids: [lid], status: "interested" } });
  ok(bulk.status === 200 && bulk.body.data.affected === 1, "bulk status");
  const exp = await call((await R("leads/export")).GET, "GET", "/api/admin/leads/export?status=interested", { cookie: rootCookie });
  ok(exp.status === 200 && (exp.res.headers.get("content-type") ?? "").includes("text/csv") && String(exp.body).includes("Asha Verma") && String(exp.body).includes("Mobile"), "CSV export with filters");
  const expNone = await call((await R("leads/export")).GET, "GET", "/api/admin/leads/export?status=converted", { cookie: rootCookie });
  ok(!String(expNone.body).includes("Asha Verma"), "CSV export respects filters");
  const delDenied = await call(leadId.DELETE, "DELETE", `/api/admin/leads/${lid}`, { cookie: csCookie, params: { id: lid } });
  ok(delDenied.status === 403, "counsellor cannot delete leads (403)");
  const del = await call(leadId.DELETE, "DELETE", `/api/admin/leads/${lid}`, { cookie: rootCookie, params: { id: lid } });
  ok(del.status === 200 && (await call(leadId.GET, "GET", `/api/admin/leads/${lid}`, { cookie: rootCookie, params: { id: lid } })).status === 404, "soft delete lead");

  // ------------------------------------------------------------------ content CRUD
  console.log("content");
  const C = bannersR;
  const CID = await import("../src/app/api/admin/content/[entity]/[id]/route") as Record<string, Handler>;
  const CBULK = await import("../src/app/api/admin/content/[entity]/bulk/route") as Record<string, Handler>;
  const n1 = await call(C.POST, "POST", "/api/admin/content/notices", { cookie: rootCookie, params: { entity: "notices" }, body: { siteKey: "guidance", title: "Counselling schedule out", category: "Admission", source: "Guidance", url: "/notices", pinned: true, status: "published" } });
  ok(n1.status === 201 && n1.body.data.pinned === true && n1.body.data.siteKey === "guidance", "notice created (pinned)");
  const nid = n1.body.data.id as string;
  const n2 = await call(CID.PATCH, "PATCH", `/api/admin/content/notices/${nid}`, { cookie: rootCookie, params: { entity: "notices", id: nid }, body: { title: "Counselling schedule released", pinned: false } });
  ok(n2.status === 200 && n2.body.data.title === "Counselling schedule released" && n2.body.data.pinned === false, "notice updated");
  const nl = await call(C.GET, "GET", "/api/admin/content/notices?q=schedule&pinned=false", { cookie: rootCookie, params: { entity: "notices" } });
  ok(nl.status === 200 && nl.body.data.some((x: any) => x.id === nid), "notice list: search + filter");
  const unknown1 = await call(C.GET, "GET", "/api/admin/content/nope", { cookie: rootCookie, params: { entity: "nope" } });
  ok(unknown1.status === 404, "unknown content entity -> 404");
  const badNotice = await call(C.POST, "POST", "/api/admin/content/notices", { cookie: rootCookie, params: { entity: "notices" }, body: { siteKey: "guidance", title: "x" } });
  ok(badNotice.status === 400, "validation failure -> 400");
  const ban = await call(C.POST, "POST", "/api/admin/content/banners", { cookie: rootCookie, params: { entity: "banners" }, body: { siteKey: "jee", alt: "Scholarship test open", title: "Apply now", href: "/registration", cta: "Apply Now", sortOrder: 1, active: true, startsAt: "2026-12-01T00:00:00Z", endsAt: "2026-12-31T00:00:00Z" } });
  ok(ban.status === 201 && ban.body.data.startsAt.startsWith("2026-12-01"), "banner created with schedule");
  const bid = ban.body.data.id as string;
  const banImg = await call(C.POST, "POST", "/api/admin/content/banners", { cookie: rootCookie, params: { entity: "banners" }, body: { siteKey: "jee", alt: "Two-image banner", href: "/x", cta: "Go", sortOrder: 99, active: true, imageUrl: "/banners/smoke-d.webp", mobileImageUrl: "/banners/smoke-m.webp", mobileImageKey: "banners/smoke-m.webp" } });
  ok(banImg.status === 201 && banImg.body.data.mobileImageUrl === "/banners/smoke-m.webp" && banImg.body.data.mobileImageKey === "banners/smoke-m.webp", "banner created with desktop + mobile image");
  const { getBanners } = await import("../src/server/content/site-content");
  const pubB = (await getBanners("jee")).find((b) => b.alt === "Two-image banner");
  ok(pubB?.image === "/banners/smoke-d.webp" && pubB?.mobileImage === "/banners/smoke-m.webp", "public loader returns image + mobileImage");
  const ban2 = await call(C.POST, "POST", "/api/admin/content/banners", { cookie: rootCookie, params: { entity: "banners" }, body: { siteKey: "all", alt: "All-site banner", href: "/", active: true } });
  ok(ban2.status === 201 && ban2.body.data.siteId === null && ban2.body.data.siteKey === null, "banner for ALL sites (site_id NULL)");
  const bb = await call(CBULK.POST, "POST", "/api/admin/content/banners/bulk", { cookie: rootCookie, params: { entity: "banners" }, body: { ids: [bid], action: "update", patch: { active: false } } });
  ok(bb.status === 200 && bb.body.data.affected === 1, "bulk toggle banner");
  const badBulk = await call(CBULK.POST, "POST", "/api/admin/content/banners/bulk", { cookie: rootCookie, params: { entity: "banners" }, body: { ids: [bid], action: "update", patch: { href: "/evil" } } });
  ok(badBulk.status === 400, "bulk rejects non-whitelisted fields");
  const post = await call(C.POST, "POST", "/api/admin/content/posts", { cookie: rootCookie, params: { entity: "posts" }, body: { siteKey: "guidance", type: "news", title: "IPU CET 2027 dates announced", body: [{ h: "Key dates", p: ["Registration opens in January."] }], status: "published", seoTitle: "IPU CET 2027" } });
  ok(post.status === 201 && post.body.data.slug === "ipu-cet-2027-dates-announced" && !!post.body.data.publishedAt && post.body.data.seoTitle === "IPU CET 2027", "post: slug + publishedAt + SEO fields");
  for (const [entity, body] of [
    ["faqs", { siteKey: "guidance", category: "General", question: "Is registration free?", answer: "See the fee page.", published: true }],
    ["testimonials", { siteKey: "guidance", name: "R. Sharma", text: "Helpful counselling", rating: 5, published: true }],
    ["downloads", { siteKey: "guidance", title: "Brochure 2027", fileType: "pdf", url: "/files/brochure.pdf", leadGated: false, published: true }],
    ["partners", { siteKey: "guidance", name: "ABC Institute", city: "Noida", active: true }],
  ] as const) {
    const r = await call(C.POST, "POST", `/api/admin/content/${entity}`, { cookie: rootCookie, params: { entity }, body: body as any });
    ok(r.status === 201, `${entity}: create`);
  }
  const nDel = await call(CID.DELETE, "DELETE", `/api/admin/content/notices/${nid}`, { cookie: rootCookie, params: { entity: "notices", id: nid } });
  ok(nDel.status === 200 && (await call(CID.GET, "GET", `/api/admin/content/notices/${nid}`, { cookie: rootCookie, params: { entity: "notices", id: nid } })).status === 404, "notice soft-deleted");

  // ------------------------------------------------------------------ colleges
  console.log("colleges");
  const D = await import("../src/app/api/admin/directory/[entity]/route") as Record<string, Handler>;
  const DID = await import("../src/app/api/admin/directory/[entity]/[id]/route") as Record<string, Handler>;
  const col = await call(D.POST, "POST", "/api/admin/directory/colleges", { cookie: rootCookie, params: { entity: "colleges" }, body: { name: "Test Institute of Technology", category: "ncr-private", city: "Noida", state: "UP", programmes: [{ name: "B.Tech CSE", dept: "Engineering", level: "UG", duration: "4 years" }] } });
  ok(col.status === 201 && col.body.data.slug === "test-institute-of-technology" && col.body.data.programmes.length === 1, "college created with programmes");
  const cid = col.body.data.id as string;
  const colUp = await call(DID.PATCH, "PATCH", `/api/admin/directory/colleges/${cid}`, { cookie: rootCookie, params: { entity: "colleges", id: cid }, body: { featured: true, hidden: false, programmes: [{ name: "B.Tech CSE", dept: "Engineering", level: "UG" }, { name: "MBA", dept: "Management", level: "PG" }] } });
  ok(colUp.status === 200 && colUp.body.data.featured === true && colUp.body.data.programmes.length === 2, "college: featured toggle + programmes replaced");
  const imp = await call((await R("directory/colleges/import")).POST, "POST", "/api/admin/directory/colleges/import", { cookie: rootCookie, body: { format: "csv", data: 'name,category,city,state,featured,programmes\n"CSV College, Delhi",ipu,Delhi,Delhi,yes,"B.Com:Commerce:UG:3 years; BBA:Management:UG"\nTest Institute of Technology,ncr-private,Noida,UP,no,\n,ipu,x,y,no,' } });
  ok(imp.status === 200 && imp.body.data.created === 1 && imp.body.data.skipped === 1 && imp.body.data.errors.length === 1, `college import CSV: ${JSON.stringify(imp.body.data)}`);
  const colList = await call(D.GET, "GET", "/api/admin/directory/colleges?featured=true", { cookie: rootCookie, params: { entity: "colleges" } });
  ok(colList.body.data.some((c: any) => c.id === cid) && colList.body.data.some((c: any) => c.name.startsWith("CSV College")), "college list filter featured");
  const edDenied = await call(D.POST, "POST", "/api/admin/directory/colleges", { cookie: csCookie, params: { entity: "colleges" }, body: { name: "No Way", category: "ipu" } });
  ok(edDenied.status === 403, "counsellor (colleges read-only) cannot create colleges");
  const dep = await call(D.POST, "POST", "/api/admin/directory/departments", { cookie: rootCookie, params: { entity: "departments" }, body: { title: "Test Dept", exams: [{ label: "CUET", slug: "cuet" }] } });
  ok(dep.status === 201 && dep.body.data.slug === "test-dept", "department created");

  // ------------------------------------------------------------------ applications / documents / payments
  console.log("applications + payments");
  const { hashPassword } = await import("../src/server/auth/password");
  const [st] = await db.insert(T.students).values({ name: "Rohan Gupta", mobile: "9123456780", email: "rohan@example.com", passwordHash: await hashPassword("Student#123"), mobileVerifiedAt: new Date() }).returning();
  await db.insert(T.studentSiteProfiles).values({ studentId: st.id, siteId: gs.id, profile: { city: "Noida", course: "B.Tech" } });
  const { getOrCreateApplication } = await import("../src/server/services/applications");
  const { application: app } = await getOrCreateApplication(gs.id, st.id);
  const { storeApplicationDocument } = await import("../src/server/providers/storage");
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  const stored = await storeApplicationDocument(app.id, "photo", { name: "me.png", mime: "image/png", body: png });
  const [doc] = await db.insert(T.applicationDocuments).values({ applicationId: app.id, type: "photo", ...stored }).returning();
  const stu = await call((await R("students")).GET, "GET", "/api/admin/students?q=rohan&city=Noida", { cookie: csCookie });
  ok(stu.status === 200 && stu.body.data.length === 1 && stu.body.data[0].siteKeys[0] === "guidance" && stu.body.data[0].applications === 1, "students list (counsellor) with site + city filter");
  const stuDet = await call((await R("students/[id]")).GET, "GET", `/api/admin/students/${st.id}`, { cookie: csCookie, params: { id: st.id } });
  ok(stuDet.status === 200 && stuDet.body.data.applications.length === 1 && !("passwordHash" in stuDet.body.data), "student detail (no password hash)");
  const AP = await R("applications");
  const apl = await call(AP.GET, "GET", "/api/admin/applications", { cookie: csCookie });
  ok(apl.status === 200 && apl.body.data.length === 1 && apl.body.meta.statusCounts.new === 1 && apl.body.data[0].docsTotal === 1, "applications list + pipeline counts + docs count");
  const APID = await R("applications/[id]");
  const dr = await call((await R("applications/[id]/documents/[docId]")).PATCH, "PATCH", `/api/admin/applications/${app.id}/documents/${doc.id}`, { cookie: csCookie, params: { id: app.id, docId: doc.id }, body: { status: "rejected" } });
  ok(dr.status === 400, "reject document needs a reason (400)");
  const dr2 = await call((await R("applications/[id]/documents/[docId]")).PATCH, "PATCH", `/api/admin/applications/${app.id}/documents/${doc.id}`, { cookie: csCookie, params: { id: app.id, docId: doc.id }, body: { status: "rejected", remarks: "Photo is blurry", notify: true } });
  ok(dr2.status === 200 && dr2.body.data.emailed === true, "reject document with reason + e-mail to student");
  const { emailOutbox } = await import("../src/server/providers/email");
  ok(emailOutbox.some((e) => e.to === "rohan@example.com" && /blurry/.test(String(e.text))), "student e-mail contains the reason");
  const dr3 = await call((await R("applications/[id]/documents/[docId]")).PATCH, "PATCH", `/api/admin/applications/${app.id}/documents/${doc.id}`, { cookie: csCookie, params: { id: app.id, docId: doc.id }, body: { status: "verified" } });
  ok(dr3.status === 200 && dr3.body.data.status === "verified" && dr3.body.data.remarks === null, "verify document");
  const du = await call((await R("applications/[id]/documents/[docId]")).GET, "GET", `/api/admin/applications/${app.id}/documents/${doc.id}`, { cookie: csCookie, params: { id: app.id, docId: doc.id } });
  ok(du.status === 200 && /sig=/.test(du.body.data.url) && du.body.data.url.startsWith("/api/admin/files/"), "document signed URL (admin-served in local dev)");
  const files = await import("../src/app/api/admin/files/[...path]/route") as Record<string, Handler>;
  const fileRes = await call(files.GET, "GET", du.body.data.url, { cookie: csCookie, params: { path: du.body.data.url.split("?")[0].replace("/api/admin/files/", "").split("/") } });
  ok(fileRes.status === 200 && (fileRes.res.headers.get("content-type") ?? "") === "image/png", "signed file is served");
  const stBad = await call((await R("applications/[id]/status")).POST, "POST", `/api/admin/applications/${app.id}/status`, { cookie: csCookie, params: { id: app.id }, body: { status: "admitted" } });
  ok(stBad.status === 409, "illegal workflow jump -> 409");
  const stRej = await call((await R("applications/[id]/status")).POST, "POST", `/api/admin/applications/${app.id}/status`, { cookie: csCookie, params: { id: app.id }, body: { status: "rejected" } });
  ok(stRej.status === 400, "reject needs remarks");
  const stForce = await call((await R("applications/[id]/status")).POST, "POST", `/api/admin/applications/${app.id}/status`, { cookie: csCookie, params: { id: app.id }, body: { status: "admitted", force: true } });
  ok(stForce.status === 403, "only Super Admin may force a status");
  for (const s of ["docs_pending", "verified"]) {
    const r = await call((await R("applications/[id]/status")).POST, "POST", `/api/admin/applications/${app.id}/status`, { cookie: csCookie, params: { id: app.id }, body: { status: s, remarks: "ok", notify: s === "verified" } });
    ok(r.status === 200 && r.body.data.status === s, `status -> ${s}`);
  }
  ok(emailOutbox.some((e) => /Verified/.test(e.subject)), "status e-mail sent when notify=true");
  const af = await call(APID.PATCH, "PATCH", `/api/admin/applications/${app.id}`, { cookie: csCookie, params: { id: app.id }, body: { remarks: "Docs complete", adminFields: { examApplicationNo: "JS-12345", examDate: "2027-01-20", admitCardUrl: "https://example.com/admit.pdf" } } });
  ok(af.status === 200 && (af.body.data.stepData.adminFields as any).examApplicationNo === "JS-12345", "set application/admit-card fields (adminFields)");
  const apd = await call(APID.GET, "GET", `/api/admin/applications/${app.id}`, { cookie: csCookie, params: { id: app.id } });
  ok(apd.status === 200 && apd.body.data.documents.length === 1 && apd.body.data.student.name === "Rohan Gupta", "application detail with student + docs");

  const { createPaymentOrder, verifyAndConfirmPayment } = await import("../src/server/services/payments");
  const { mockCheckoutComplete } = await import("../src/server/providers/payments");
  await db.update(T.siteSettings).set({ registrationFeePaise: 50000 }).where(eq(T.siteSettings.siteId, gs.id));
  const { order } = await createPaymentOrder({ applicationId: app.id, studentId: st.id });
  await verifyAndConfirmPayment({ orderId: order.orderId, ...mockCheckoutComplete(order.orderId) });
  const pl = await call(paymentsR.GET, "GET", "/api/admin/payments?status=paid", { cookie: rootCookie });
  ok(pl.status === 200 && pl.body.data.length === 1 && pl.body.meta.sums.paid.paise === 50000 && pl.body.data[0].studentName === "Rohan Gupta", "payments list + sums");
  const pid = pl.body.data[0].id as string;
  const PID = await R("payments/[id]");
  ok((await call(PID.PATCH, "PATCH", `/api/admin/payments/${pid}`, { cookie: csCookie, params: { id: pid }, body: { action: "refund", reason: "dup" } })).status === 403, "counsellor cannot refund (no payments perm)");
  const rc = await call((await R("payments/[id]/receipt")).GET, "GET", `/api/admin/payments/${pid}/receipt`, { cookie: rootCookie, params: { id: pid } });
  ok(rc.status === 200 && String(rc.body).includes("Payment receipt") && String(rc.body).includes("Rohan Gupta"), "receipt HTML");
  const pex = await call((await R("payments/export")).GET, "GET", "/api/admin/payments/export?status=paid", { cookie: rootCookie });
  ok(pex.status === 200 && String(pex.body).includes("500.00"), "payments CSV export");
  const rf = await call(PID.PATCH, "PATCH", `/api/admin/payments/${pid}`, { cookie: rootCookie, params: { id: pid }, body: { action: "refund", reason: "Duplicate payment", reference: "rfnd_1" } });
  ok(rf.status === 200 && rf.body.data.status === "refunded", "mark refunded");
  ok((await call(PID.PATCH, "PATCH", `/api/admin/payments/${pid}`, { cookie: rootCookie, params: { id: pid }, body: { action: "refund", reason: "again" } })).status === 409, "cannot refund twice (409)");

  // ------------------------------------------------------------------ settings / team / audit / dashboard / upload
  console.log("settings, team, audit, dashboard, upload");
  const SET = await R("settings");
  const sg = await call(SET.GET, "GET", "/api/admin/settings?site=guidance", { cookie: rootCookie });
  ok(sg.status === 200 && !!sg.body.data.settings.contact && sg.body.data.site.key === "guidance", "settings GET");
  const sp = await call(SET.PATCH, "PATCH", "/api/admin/settings?site=guidance", { cookie: rootCookie, body: { countdownLabel: "Last date to apply", countdownDate: "2027-01-31T18:30:00Z", registrationFeePaise: 60000, analytics: { gaId: "G-TEST123" }, theme: { navy: "#112233", navyDark: "#001122", accent: "#ff0033", accent2: "#ffaa00", bg: "#ffffff" }, tagline: "New tagline" } });
  ok(sp.status === 200, "settings PATCH (countdown, fee, analytics, theme, tagline)");
  const sg2 = await call(SET.GET, "GET", "/api/admin/settings?site=guidance", { cookie: rootCookie });
  ok(sg2.body.data.settings.registrationFeePaise === 60000 && sg2.body.data.settings.analytics.gaId === "G-TEST123" && sg2.body.data.site.tagline === "New tagline", "settings persisted");
  ok((await call(SET.PATCH, "PATCH", "/api/admin/settings?site=guidance", { cookie: rootCookie, body: { theme: { navy: "red", navyDark: "#001122", accent: "#ff0033", accent2: "#ffaa00", bg: "#ffffff" } } })).status === 400, "settings: invalid colour -> 400");
  ok((await call(SET.PATCH, "PATCH", "/api/admin/settings?site=guidance", { cookie: csCookie, body: { registrationFeePaise: 1 } })).status === 403, "counsellor cannot edit settings");
  ok((await call(SET.PATCH, "PATCH", "/api/admin/settings", { cookie: rootCookie, body: { tagline: "x" } })).status === 400, "settings needs ?site=");

  const ROLES = await R("team/roles");
  const rl = await call(ROLES.GET, "GET", "/api/admin/team/roles", { cookie: rootCookie });
  ok(rl.status === 200 && rl.body.data.roles.length === 6 && rl.body.data.roles.find((r: any) => r.key === "viewer").permissions.includes("leads:view"), "roles + matrix");
  const RK = await R("team/roles/[key]");
  const perms = rl.body.data.roles.find((r: any) => r.key === "counsellor").permissions.filter((p: string) => p !== "leads:export");
  const rput = await call(RK.PUT, "PUT", "/api/admin/team/roles/counsellor", { cookie: rootCookie, params: { key: "counsellor" }, body: { permissions: [...perms, "payments:view"] } });
  ok(rput.status === 200, "edit permission matrix (counsellor: -leads:export, +payments:view)");
  ok((await call(paymentsR.GET, "GET", "/api/admin/payments", { cookie: csCookie })).status === 200, "matrix edit applies immediately (counsellor can now view payments)");
  ok((await call((await R("leads/export")).GET, "GET", "/api/admin/leads/export", { cookie: csCookie })).status === 403, "matrix edit applies immediately (leads:export removed -> 403)");
  ok((await call(RK.PUT, "PUT", "/api/admin/team/roles/counsellor", { cookie: csCookie, params: { key: "counsellor" }, body: { permissions: [] } })).status === 403, "non-super cannot edit the matrix");
  ok((await call(RK.PUT, "PUT", "/api/admin/team/roles/super_admin", { cookie: rootCookie, params: { key: "super_admin" }, body: { permissions: [] } })).status === 400, "super_admin role is fixed");
  const uid = created1.body.data.id as string;
  const UID = await R("team/users/[id]");
  const up = await call(UID.PATCH, "PATCH", `/api/admin/team/users/${uid}`, { cookie: rootCookie, params: { id: uid }, body: { access: [{ siteKey: "guidance", roleKey: "viewer" }, { siteKey: "jee", roleKey: "counsellor" }] } });
  ok(up.status === 200 && up.body.data.access.length === 2, "change roles per site");
  ok((await call(me, "GET", "/api/admin/auth/me", { cookie: csCookie })).status === 401, "role change revokes the user's old sessions");
  const selfDis = await call(UID.PATCH, "PATCH", `/api/admin/team/users/${root1}`, { cookie: rootCookie, params: { id: root1 }, body: { status: "disabled" } });
  ok(selfDis.status === 403, "cannot disable yourself");
  const rp = await call((await R("team/users/[id]/reset-password")).POST, "POST", `/api/admin/team/users/${uid}/reset-password`, { cookie: rootCookie, params: { id: uid } });
  ok(rp.status === 200 && /reset-password\?token=/.test(rp.body.data.devResetUrl), "admin triggers password reset link");
  const token = new URL(rp.body.data.devResetUrl).searchParams.get("token")!;
  const rs = await call((await R("auth/reset")).POST, "POST", "/api/admin/auth/reset", { body: { token, password: "Brand#New99" } });
  ok(rs.status === 200, "reset password with token");
  ok((await call((await R("auth/reset")).POST, "POST", "/api/admin/auth/reset", { body: { token, password: "Another#99" } })).status === 400, "reset token is single-use");
  const cl2 = await call(login, "POST", "/api/admin/auth/login", { body: { email: "counsel@example.com", password: "Brand#New99" } });
  ok(cl2.status === 200, "login with the new password");
  const ch = await call((await R("auth/change-password")).POST, "POST", "/api/admin/auth/change-password", { cookie: cookieOf(cl2), body: { currentPassword: "wrong", newPassword: "Whatever#1" } });
  ok(ch.status === 400, "change password: wrong current -> 400");
  const ch2 = await call((await R("auth/change-password")).POST, "POST", "/api/admin/auth/change-password", { cookie: cookieOf(cl2), body: { currentPassword: "Brand#New99", newPassword: "Whatever#1" } });
  ok(ch2.status === 200 && cookieOf(ch2).startsWith("admin_session="), "change password re-issues the session");
  ok((await call(me, "GET", "/api/admin/auth/me", { cookie: cookieOf(cl2) })).status === 401, "change password revokes the old session");
  const lo = await call(logout, "POST", "/api/admin/auth/logout", { cookie: rootCookie });
  ok(lo.status === 200 && /Max-Age=0/.test(lo.res.headers.get("set-cookie") ?? ""), "logout clears cookie");

  const AUD = await R("audit");
  const au = await call(AUD.GET, "GET", "/api/admin/audit?action=lead&pageSize=50", { cookie: rootCookie });
  ok(au.status === 200 && au.body.data.some((r: any) => r.action === "lead.create") && au.body.data.some((r: any) => r.action === "lead.export"), "audit log: lead.* entries (filter by action prefix)");
  const au2 = await call(AUD.GET, "GET", "/api/admin/audit?q=notice", { cookie: rootCookie });
  ok(au2.body.data.some((r: any) => r.action === "notice.create") && au2.body.data.some((r: any) => r.action === "notice.delete"), "audit log: notice create + delete");
  const au3 = await call(AUD.GET, "GET", "/api/admin/audit?action=auth", { cookie: rootCookie });
  ok(au3.body.data.some((r: any) => r.action === "auth.login") && au3.body.data.some((r: any) => r.action === "auth.login_failed"), "audit log: login + failed login");
  ok(!JSON.stringify(au.body).includes("Counsel#123"), "audit log never stores passwords");
  const rec = await call((await R("recent")).GET, "GET", "/api/admin/recent", { cookie: rootCookie });
  ok(rec.status === 200 && rec.body.data.length > 0 && typeof rec.body.data[0].text === "string", "recent changes feed");

  const dash = await call((await R("dashboard")).GET, "GET", "/api/admin/dashboard", { cookie: rootCookie });
  ok(dash.status === 200 && dash.body.data.dates.length === 30 && dash.body.data.trend.leads.length === 30 && dash.body.data.trend.signups.length === 30, "dashboard: 30-day trend series");
  ok(dash.body.data.applications.value === 1 && dash.body.data.signups.value === 1 && Array.isArray(dash.body.data.sources) && dash.body.data.payments.count === 0 && dash.body.data.payments.prevPaise === 0, `dashboard: apps=${dash.body.data.applications?.value} signups=${dash.body.data.signups?.value} (refunded payment not counted)`);
  ok(Array.isArray(dash.body.data.funnel.guidance) && dash.body.data.funnel.guidance.some((x: any) => x.stage === "Applications"), "dashboard: per-site funnel");
  const dashJee = await call((await R("dashboard")).GET, "GET", "/api/admin/dashboard?site=jee", { cookie: rootCookie });
  ok(dashJee.status === 200 && dashJee.body.data.applications.value === 0, "dashboard per site (jee has no applications)");
  const csLogin = await call(login, "POST", "/api/admin/auth/login", { body: { email: "counsel@example.com", password: "Whatever#1" } });
  const dashCs = await call((await R("dashboard")).GET, "GET", "/api/admin/dashboard", { cookie: cookieOf(csLogin) });
  ok(dashCs.status === 200 && dashCs.body.data.visible.leads && dashCs.body.data.visible.payments && !!dashCs.body.data.leads, "dashboard for a limited role (only permitted blocks)");
  const dashViewer = await call((await R("dashboard")).GET, "GET", "/api/admin/dashboard?site=cuet", { cookie: cookieOf(csLogin) });
  ok(dashViewer.status === 403, "dashboard: site without access -> 403");

  const UP = await R("upload");
  const fd = new FormData();
  fd.set("file", new File([png], "logo.png", { type: "image/png" }));
  fd.set("kind", "image"); fd.set("folder", "logos");
  const up1 = await call(UP.POST, "POST", "/api/admin/upload?site=guidance", { cookie: rootCookie, form: fd });
  ok(up1.status === 200 && up1.body.data.key.startsWith("uploads/guidance/logos/") && !!up1.body.data.url, "upload image -> key + url");
  const fd2 = new FormData();
  fd2.set("file", new File([Buffer.from("<script>alert(1)</script>")], "x.png", { type: "image/png" })); fd2.set("kind", "image");
  ok((await call(UP.POST, "POST", "/api/admin/upload", { cookie: rootCookie, form: fd2 })).status === 400, "upload: fake image rejected (magic bytes)");
  const fd3 = new FormData();
  fd3.set("file", new File([Buffer.concat([Buffer.from("%PDF-1.4"), Buffer.alloc(5 * 1024 * 1024)])], "big.pdf", { type: "application/pdf" })); fd3.set("kind", "pdf");
  ok((await call(UP.POST, "POST", "/api/admin/upload", { cookie: rootCookie, form: fd3 })).status === 400, "upload: > 4 MB rejected");
  const fd4 = new FormData();
  fd4.set("file", new File([Buffer.concat([Buffer.from("%PDF-1.4"), Buffer.alloc(100)])], "form.pdf", { type: "application/pdf" })); fd4.set("kind", "image");
  ok((await call(UP.POST, "POST", "/api/admin/upload", { cookie: rootCookie, form: fd4 })).status === 400, "upload: pdf rejected when kind=image");
  const fd5 = new FormData();
  fd5.set("file", new File([png], "p.png", { type: "image/png" }));
  ok((await call(UP.POST, "POST", "/api/admin/upload", { cookie: cookieOf(csLogin), form: fd5 })).status === 403, "upload: counsellor (no content/settings perms) -> 403");

  void js; void and;
  await closeDb();
}

main()
  .then(() => {
    console.log(`\n${passed} passed, ${failures.length} failed`);
    if (failures.length) { console.log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
    process.exit(0);
  })
  .catch((e) => { console.error(e); process.exit(1); });
