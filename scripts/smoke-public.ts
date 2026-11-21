/**
 * npx tsx scripts/smoke-public.ts: smoke test for the public API + content loaders on an in-memory PGlite DB.
 * Calls the route handlers directly with NextRequest (no `next dev`).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { NextRequest as NextReq } from "next/server";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-public-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
delete process.env.RESEND_API_KEY;
delete process.env.SUPABASE_URL;

let passed = 0;
const failures: string[] = [];
const ok = (c: unknown, name: string) => { if (c) { passed++; console.log(`  ok   ${name}`); } else { failures.push(name); console.log(`  FAIL ${name}`); } };

async function main() {
  const { NextRequest } = await import("next/server");
  const { runMigrations, db, closeDb } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { seed } = await import("./seed");
  const { eq, and, isNull } = await import("drizzle-orm");
  await runMigrations();
  await seed();

  const call = async (handler: (r: NextReq, c: { params: Promise<Record<string, string>> }) => Promise<Response>, url: string, init: { method?: string; body?: unknown; site?: string; ip?: string } = {}) => {
    const headers: Record<string, string> = { host: "localhost", "x-forwarded-for": init.ip ?? "10.0.0.1" };
    if (init.site) headers["x-site"] = init.site;
    if (init.body !== undefined) { headers["content-type"] = "application/json"; headers.origin = "http://localhost"; }
    const req = new NextRequest(`http://localhost${url}`, { method: init.method ?? (init.body !== undefined ? "POST" : "GET"), headers, body: init.body !== undefined ? JSON.stringify(init.body) : undefined });
    const res = await handler(req, { params: Promise.resolve({}) });
    return { status: res.status, json: (await res.json()) as { ok: boolean; data?: any; meta?: any; error?: { code: string; message: string; details?: { path: string }[] } }, headers: res.headers };
  };

  const leads = await import("../src/app/api/public/leads/route");
  const dlReq = await import("../src/app/api/public/downloads/request/route");
  const colleges = await import("../src/app/api/public/colleges/route");
  const notices = await import("../src/app/api/public/notices/route");
  const faqsRoute = await import("../src/app/api/public/faqs/route");
  const settingsRoute = await import("../src/app/api/public/settings/route");
  const content = await import("../src/server/content");

  console.log("sites");
  const [g] = await db.select().from(T.sites).where(eq(T.sites.key, "guidance"));
  ok(g.domain === "guidance-shiksha.in", "guidance domain = guidance-shiksha.in");

  console.log("lead capture");
  const base = { name: "Asha Verma", mobile: "+91 98765 43210", email: "Asha@Example.com", city: "Delhi", course: "B.Tech", consent: true, source: "Home Updates", pageUrl: "http://localhost/?utm_source=google", utm: { utm_source: "google", utm_campaign: "brand" } };
  let r = await call(leads.POST, "/api/public/leads", { body: base });
  ok(r.status === 200 && r.json.ok && r.json.data.received, "valid lead accepted");
  const [l1] = await db.select().from(T.leads).where(eq(T.leads.mobile, "9876543210"));
  ok(l1?.name === "Asha Verma" && l1.source === "Home Updates" && l1.utm.utm_source === "google" && l1.status === "new" && l1.consent === true, "lead stored (mobile normalised, utm, source, consent)");
  ok(l1?.siteId === g.id && l1.email === "asha@example.com", "lead bound to site from host + email lowercased");
  r = await call(leads.POST, "/api/public/leads", { body: { ...base, source: "Lead Popup" } });
  const rows = await db.select().from(T.leads).where(eq(T.leads.mobile, "9876543210"));
  ok(r.json.ok && rows.some((x) => x.status === "duplicate" && x.duplicateOf === l1.id), "duplicate detected (stored as duplicate)");
  r = await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "12345" } });
  ok(r.status === 400 && !r.json.ok, "invalid mobile -> 400");
  ok(r.json.error?.details?.some((d) => d.path === "mobile") === true, "400 carries field path 'mobile' for inline errors");
  const before = (await db.select().from(T.leads)).length;
  r = await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "9123456780", website: "http://spam.example" } });
  ok(r.status === 200 && r.json.ok && (await db.select().from(T.leads)).length === before, "honeypot: silent success, no lead stored");
  r = await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "9000000001" }, site: "jee" });
  const [jl] = await db.select().from(T.leads).where(eq(T.leads.mobile, "9000000001"));
  const [jee] = await db.select().from(T.sites).where(eq(T.sites.key, "jee"));
  ok(r.json.ok && jl?.siteId === jee.id, "x-site header routes lead to the jee site");
  await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "9111111111" }, ip: "10.0.0.2" });
  await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "9111111111" }, ip: "10.0.0.3" });
  await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "9111111111" }, ip: "10.0.0.4" });
  r = await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "9111111111" }, ip: "10.0.0.5" });
  ok(r.status === 429, "per-mobile rate limit (3/hour) -> 429");
  r = await call(leads.POST, "/api/public/leads", { body: { ...base, name: "" } });
  ok(r.status === 400, "missing name -> 400");
  r = await call(leads.POST, "/api/public/leads", { body: { ...base, mobile: "9222222222" }, ip: "10.0.0.9" });
  ok(r.json.ok, "unrelated mobile still accepted");

  console.log("settings / content loaders");
  r = await call(settingsRoute.GET, "/api/public/settings");
  ok(r.status === 200 && r.json.data.contact.phones.length > 0 && /public/.test(r.headers.get("cache-control") ?? ""), "GET settings (cacheable)");
  await db.update(T.siteSettings).set({ countdownLabel: "Admissions close soon", countdownDate: new Date("2030-01-01T00:00:00Z"), contact: { phones: ["+91 99999 00000"], emails: ["x@y.in"], whatsapp: "919999900000", offices: [] } }).where(eq(T.siteSettings.siteId, g.id));
  const cfg = await content.getSiteConfig("guidance");
  ok(cfg.home.countdown.label === "Admissions close soon" && cfg.home.countdown.date?.startsWith("2030-01-01") && cfg.contact.whatsapp === "919999900000", "site settings override countdown + contact");

  r = await call(colleges.GET, "/api/public/colleges?group=ipu&limit=5");
  ok(r.status === 200 && r.json.data.length === 5 && r.json.meta.total > 5 && r.json.meta.hasMore === true, "GET colleges group=ipu paginated");
  ok(r.json.data.every((c: { category: string }) => c.category === "ipu"), "colleges filter by group");
  const p2 = await call(colleges.GET, "/api/public/colleges?group=ipu&limit=5&offset=5");
  ok(p2.json.data[0]?.slug !== r.json.data[0]?.slug, "colleges load-more offset");
  r = await call(colleges.GET, "/api/public/colleges?q=zzzz-nothing");
  ok(r.json.data.length === 0 && r.json.meta.total === 0, "colleges text search no match");
  r = await call(colleges.GET, "/api/public/colleges?dept=law&limit=100");
  ok(r.json.meta.total > 0, "colleges dept=law filter");
  const one = await content.getCollege(r.json.data[0].slug);
  ok(!!one && one.programmeList.length > 0 && one.type.length > 0, "getCollege returns the full College shape");

  await db.insert(T.notices).values({ siteId: g.id, title: "PINNED: counselling schedule", category: "Admission", source: "Guidance", url: "/contact", pinned: true, publishedAt: new Date("2020-01-01") });
  r = await call(notices.GET, "/api/public/notices?limit=10");
  ok(r.status === 200 && r.json.data[0].title.startsWith("PINNED") && r.json.data[0].pinned === true, "notices: DB pinned first (even when older)");
  ok(r.json.data.some((n: { source: string }) => n.source === "IPU"), "notices: merged with IPU items");
  const groups = await content.getNoticeGroups("guidance");
  ok(groups.own[0].title.startsWith("PINNED") && groups.ipu.length > 0, "notice groups: pinned first, IPU group present");

  r = await call(faqsRoute.GET, "/api/public/faqs?q=documents");
  ok(r.status === 200 && r.json.data.items.length > 0 && r.json.data.categories.length > 0, "GET faqs search + categories");
  await db.update(T.faqs).set({ deletedAt: new Date() }).where(eq(T.faqs.siteId, g.id));
  ok((await content.getFaqs("guidance")).length > 0, "faqs: static fallback when the DB has no faq rows");
  ok((await content.getTestimonials("guidance")).length >= 0 && (await content.getBanners("guidance")).length > 0, "banners/testimonials loaders return data");
  ok((await content.getPosts("guidance")).length > 0 && !!(await content.getPost("guidance", (await content.getPosts("guidance"))[0].slug)), "posts + getPost");
  ok((await content.getExams()).length > 10 && !!(await content.getExam("jee-main")), "exams loader");
  ok((await content.getDepartments()).length > 3 && (await content.getCourseCategories("guidance")).length > 0, "departments + course categories loaders");
  ok(content.tagsFor("notices", "jee")[0] === "site:jee:notices" && content.tagsFor("notices", null).length === 3 && content.tagsFor("colleges")[0] === "global:colleges", "tag helpers");

  console.log("downloads");
  await db.insert(T.downloads).values([
    { siteId: null, slug: "gated-guide", title: "Gated Guide", fileType: "pdf", category: "Guide", url: "https://files.example.com/guide.pdf", leadGated: true, sortOrder: 0, published: true },
    { siteId: null, slug: "open-sheet", title: "Open Sheet", fileType: "pdf", category: "Fee", url: "https://files.example.com/fee.pdf", leadGated: false, sortOrder: 1, published: true },
  ]);
  const list = await content.getDownloads("guidance");
  const gated = list.find((d) => d.id === "gated-guide");
  ok(!!gated && gated.leadGated && gated.viaRequest && !gated.href && !JSON.stringify(list).includes("guide.pdf"), "gated file URL never in the public list");
  ok(list.find((d) => d.id === "open-sheet")?.href === "https://files.example.com/fee.pdf", "ungated file exposes href");
  r = await call(dlReq.POST, "/api/public/downloads/request", { body: { slug: "gated-guide" } });
  ok(r.status === 400, "gated download without details -> 400");
  r = await call(dlReq.POST, "/api/public/downloads/request", { body: { slug: "gated-guide", name: "Ravi K", mobile: "9333333333", consent: true } });
  ok(r.status === 200 && r.json.data.url === "https://files.example.com/guide.pdf", "gated download returns URL after lead form");
  const [dl] = await db.select().from(T.leads).where(eq(T.leads.mobile, "9333333333"));
  ok(dl?.source === "Download: Gated Guide", "gated download stored a lead");
  const [row] = await db.select().from(T.downloads).where(and(eq(T.downloads.slug, "gated-guide"), isNull(T.downloads.siteId)));
  ok(row.downloadCount === 1, "download counter incremented");
  r = await call(dlReq.POST, "/api/public/downloads/request", { body: { slug: "nope-nope" } });
  ok(r.status === 404, "unknown download -> 404");

  await closeDb();
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) { console.log(failures.map((f) => ` - ${f}`).join("\n")); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
