/**
 * npm run db:seed: idempotent seed. Safe to run on every deploy: existing rows are never overwritten
 * (admin edits survive); content tables are only filled when empty.
 */
import { randomBytes } from "node:crypto";
import { and, count, eq, isNull, sql } from "drizzle-orm";
import { loadEnv } from "./_env";
import type { PgTable } from "drizzle-orm/pg-core";

import { guidance } from "../src/sites/guidance";
import { jee } from "../src/sites/jee";
import { cuet } from "../src/sites/cuet";
import type { SiteConfig } from "../src/sites/types";
import { COLLEGES, deptSlug } from "../src/data/colleges";
import { POSTS } from "../src/data/posts";
import { getFaqs } from "../src/data/faqs";
import { DOWNLOADS } from "../src/data/downloads";
import { EXAMS_LIST } from "../src/data/exams-list";
import { COURSE_CATEGORIES, DEPT_INFO } from "../src/data/courses";
import { EXAMS } from "../src/data/exams";
import { OWN_NOTICES, STATIC_OFFICIAL_NOTICES } from "../src/lib/notices";
import { getLegal, type LegalKind } from "../src/data/legal";
import { slugify } from "./lib/import-common";
import { defaultCatalogScope } from "../src/server/content/catalog-scope";

const SITE_CONFIGS: { cfg: SiteConfig; prefix: string }[] = [
  { cfg: guidance, prefix: "GS" },
  { cfg: jee, prefix: "JS" },
  { cfg: cuet, prefix: "CS" },
];

export type SeedResult = { adminEmail: string; generatedPassword?: string; counts: Record<string, number> };

export async function seed(): Promise<SeedResult> {
  const { db, dbReady } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { ROLE_KEYS } = await import("../src/server/db/enums");
  const { ROLE_DEFAULT_PERMISSIONS, ROLE_META } = await import("../src/server/rbac-defaults");
  const { hashPassword } = await import("../src/server/auth/password");
  const { clearSiteCache } = await import("../src/server/services/sites");
  await dbReady();

  const empty = async (t: PgTable) => ((await db.select({ n: count() }).from(t))[0].n === 0);
  const chunks = <X,>(a: X[], n = 400): X[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
  const result: SeedResult = { adminEmail: "", counts: {} };

  // ---- sites + settings ----------------------------------------------------------------------
  const siteId: Record<string, string> = {};
  for (const { cfg, prefix } of SITE_CONFIGS) {
    const [row] = await db.insert(T.sites).values({
      key: cfg.key, domain: cfg.domain, name: cfg.name, shortName: cfg.shortName, tagline: cfg.tagline, legalEntity: cfg.legalEntity, appNoPrefix: prefix,
    }).onConflictDoUpdate({ target: T.sites.key, set: { domain: cfg.domain } }).returning(); // keeps the domain in sync with src/sites config (guidance = guidanceshiksha.in); other columns stay admin-owned
    siteId[cfg.key] = row.id;

    const feeText = cfg.key === "guidance" ? "" : (EXAMS[cfg.key as "jee" | "cuet"]?.fee ?? "");
    const m = /Rs\.?\s*([\d,]+)/.exec(feeText);
    const countdown = cfg.home.countdown;
    await db.insert(T.siteSettings).values({
      siteId: row.id,
      contact: { phones: cfg.contact.phones.slice(0, 2), emails: cfg.contact.emails.slice(0, 2), whatsapp: cfg.contact.whatsapp, offices: cfg.contact.offices, hours: cfg.contact.hours },
      countdownDate: countdown.date ? new Date(countdown.date) : null,
      countdownLabel: countdown.label,
      countdownText: countdown.text,
      theme: cfg.theme,
      seo: cfg.seo,
      social: cfg.contact.social,
      analytics: {},
      registrationFeePaise: m ? Number(m[1].replace(/,/g, "")) * 100 : null, // null = "To be announced"
      enabledFeatures: { registration: true, payments: true, leads: true, notices: true, blog: true },
    }).onConflictDoNothing();

    // Columns added in migration 0003: fill ONLY while still empty (never overwrite what an admin set).
    const brand = `/brand/${cfg.key}_brand/${cfg.key}`;
    const head = cfg.contact.offices[0];
    const scope = defaultCatalogScope(cfg.key);
    await db.update(T.siteSettings).set({
      logoLightKey: sql`coalesce(${T.siteSettings.logoLightKey}, ${`${brand}-logo.webp`})`,
      logoDarkKey: sql`coalesce(${T.siteSettings.logoDarkKey}, ${`${brand}-logo-white.webp`})`,
      iconKey: sql`coalesce(${T.siteSettings.iconKey}, ${`${brand}-icon.webp`})`,
      ogImageKey: sql`coalesce(${T.siteSettings.ogImageKey}, ${`${brand}-og.webp`})`,
      address: sql`coalesce(${T.siteSettings.address}, ${head?.address ?? null})`,
      officeHours: sql`coalesce(${T.siteSettings.officeHours}, ${cfg.contact.hours ?? null})`,
      catalogScope: sql`coalesce(${T.siteSettings.catalogScope}, ${JSON.stringify(scope)}::jsonb)`,
    }).where(eq(T.siteSettings.siteId, row.id));
  }
  clearSiteCache();
  result.counts.sites = SITE_CONFIGS.length;

  // ---- roles + permissions -------------------------------------------------------------------
  const roleId: Record<string, string> = {};
  for (const key of ROLE_KEYS) {
    const [r] = await db.insert(T.roles).values({ key, label: ROLE_META[key].label, description: ROLE_META[key].description })
      .onConflictDoUpdate({ target: T.roles.key, set: { label: ROLE_META[key].label, description: ROLE_META[key].description } }).returning();
    roleId[key] = r.id;
    const perms = Object.entries(ROLE_DEFAULT_PERMISSIONS[key]).flatMap(([feature, actions]) =>
      actions.map((action) => ({ roleId: r.id, feature: feature as never, action })));
    for (const c of chunks(perms)) await db.insert(T.rolePermissions).values(c).onConflictDoNothing();
  }
  result.counts.roles = ROLE_KEYS.length;

  // ---- first super admin ---------------------------------------------------------------------
  const prod = process.env.NODE_ENV === "production";
  let email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  let password = process.env.ADMIN_PASSWORD;
  if (prod && (!email || !password)) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required to seed in production");
  email ||= "admin@example.com";
  const [existingAdmin] = await db.select().from(T.adminUsers).where(eq(T.adminUsers.email, email)).limit(1);
  if (!existingAdmin) {
    if (!password) { password = randomBytes(9).toString("base64url") + "9a"; result.generatedPassword = password; }
    await db.insert(T.adminUsers).values({ email, name: "Super Admin", passwordHash: await hashPassword(password), isSuperAdmin: true });
    const [u] = await db.select().from(T.adminUsers).where(eq(T.adminUsers.email, email)).limit(1);
    // also record the role assignment so the user list shows "Super Admin" on every site
    for (const id of Object.values(siteId)) await db.insert(T.userSiteRoles).values({ userId: u.id, siteId: id, roleId: roleId.super_admin }).onConflictDoNothing();
  }
  result.adminEmail = email;

  // ---- colleges (per slug: rows added by imports or edited by admins are never touched) ------
  for (const part of chunks(COLLEGES, 50)) {
    const slugs = new Set((await db.select({ slug: T.colleges.slug }).from(T.colleges)).map((r) => r.slug));
    const fresh = part.filter((c) => !slugs.has(c.slug));
    if (!fresh.length) continue;
    const rows = await db.insert(T.colleges).values(fresh.map((c) => ({
      slug: c.slug, name: c.name, shortName: c.shortName, category: c.category, ownership: c.ownership, city: c.city, state: c.state || null,
      address: c.address, established: c.established ? String(c.established) : null, affiliation: c.affiliation, approvals: c.approvals,
      website: c.website ?? null, approxFeeText: c.approxFee?.text ?? null, approxFeeSourceUrl: c.approxFee?.sourceUrl ?? null,
      about: c.about, highlights: c.highlights, contactPhone: c.contact.phone ?? null, contactEmail: c.contact.email ?? null,
      sources: c.sources, verified: c.verified, sortOrder: COLLEGES.indexOf(c),
    }))).onConflictDoNothing({ target: T.colleges.slug }).returning({ id: T.colleges.id, slug: T.colleges.slug });
    const idBySlug = new Map(rows.map((r) => [r.slug, r.id]));
    const progs = fresh.flatMap((c) => c.programmeList.map((p, i) => ({
      collegeId: idBySlug.get(c.slug) as string, name: p.name, dept: p.dept, level: p.level, duration: p.duration ?? null, intake: p.intake ?? null, sortOrder: i,
    }))).filter((p) => p.collegeId);
    for (const c of chunks(progs)) await db.insert(T.collegeProgrammes).values(c);
  }
  result.counts.colleges = (await db.select({ n: count() }).from(T.colleges))[0].n;

  // ---- departments / courses / categories / exams (per row; never overwrite) ------------------
  const usedCourseSlugs = new Set((await db.select({ s: T.courses.slug }).from(T.courses)).map((r) => r.s).filter(Boolean) as string[]);
  for (const [i, d] of DEPT_INFO.entries()) {
    await db.insert(T.departments).values({ slug: deptSlug(d.dept), title: d.dept, blurb: d.blurb, eligibility: d.eligibility, exams: d.exams, sortOrder: i })
      .onConflictDoNothing({ target: T.departments.slug });
    const [dep] = await db.select().from(T.departments).where(eq(T.departments.slug, deptSlug(d.dept))).limit(1);
    // an import may have created the department first (title only): fill its still-empty descriptive fields
    if (!dep.blurb) await db.update(T.departments).set({ blurb: d.blurb, eligibility: dep.eligibility ?? d.eligibility, exams: d.exams, sortOrder: i }).where(eq(T.departments.id, dep.id));
    for (const [j, c] of d.courses.entries()) {
      let slug = slugify(c.name);
      for (let n = 2; usedCourseSlugs.has(slug); n++) slug = `${slugify(c.name)}-${n}`;
      const ins = await db.insert(T.courses).values({ departmentId: dep.id, name: c.name, level: c.level, sortOrder: j, slug }).onConflictDoNothing().returning({ id: T.courses.id });
      if (ins.length) usedCourseSlugs.add(slug);
    }
  }
  for (const [i, c] of COURSE_CATEGORIES.entries()) {
    await db.insert(T.courseCategories).values({
      slug: c.slug, title: c.title, programmeGroup: c.group, summary: c.summary, programmes: c.programmes, eligibility: c.eligibility, siteKeys: c.sites, sortOrder: i,
    }).onConflictDoNothing({ target: T.courseCategories.slug });
  }
  for (const c of chunks(EXAMS_LIST, 50)) {
    await db.insert(T.exams).values(c.map((e) => ({
      slug: e.slug, name: e.name, fullName: e.full, examGroup: e.group, conductingBody: e.body, level: e.level, mode: e.mode, short: e.short, about: e.about,
      usedFor: e.usedFor, eligibility: e.eligibility, documents: e.documents, pattern: e.pattern, website: e.website, collegesQuery: e.collegesQuery,
      verify: e.verify, related: e.related, sortOrder: EXAMS_LIST.indexOf(e),
    }))).onConflictDoNothing({ target: T.exams.slug });
  }
  result.counts.exams = EXAMS_LIST.length;
  // exam -> programme links, from the department -> exams mapping already in DEPT_INFO (no new claims)
  {
    const exs = new Map((await db.select({ id: T.exams.id, slug: T.exams.slug }).from(T.exams)).map((e) => [e.slug, e.id]));
    const links: { examId: string; courseId: string }[] = [];
    for (const d of DEPT_INFO) {
      const [dep] = await db.select({ id: T.departments.id }).from(T.departments).where(eq(T.departments.slug, deptSlug(d.dept))).limit(1);
      const cs = await db.select({ id: T.courses.id, name: T.courses.name }).from(T.courses).where(eq(T.courses.departmentId, dep.id));
      const names = new Set(d.courses.map((c) => c.name));
      for (const e of d.exams) { const examId = exs.get(e.slug); if (examId) for (const c of cs) if (names.has(c.name)) links.push({ examId, courseId: c.id }); }
    }
    for (const c of chunks(links)) await db.insert(T.examCourses).values(c).onConflictDoNothing();
    result.counts.exam_courses = (await db.select({ n: count() }).from(T.examCourses))[0].n;
  }

  // ---- notices -------------------------------------------------------------------------------
  if (await empty(T.notices)) {
    const all = [...STATIC_OFFICIAL_NOTICES, ...OWN_NOTICES];
    await db.insert(T.notices).values(all.map((n) => ({
      siteId: n.source === "Guidance" ? siteId.guidance : n.source === "JEE Scholarship" ? siteId.jee : n.source === "CUET Scholarship" ? siteId.cuet : null,
      title: n.title, category: n.category, source: n.source, url: n.url, publishedAt: new Date(n.date), externalId: n.id,
    })));
  }

  // ---- posts (null site = all three) ---------------------------------------------------------
  if (await empty(T.posts)) {
    const rows = POSTS.flatMap((p) => {
      const targets = p.sites.length === 3 ? [null] : p.sites.map((s) => siteId[s]);
      return targets.map((sid) => ({
        siteId: sid, type: p.type, slug: p.slug, title: p.title, excerpt: p.excerpt, body: p.body, category: p.category, readMins: p.readMins,
        status: "published" as const, publishedAt: new Date(p.date), seoTitle: p.title, seoDescription: p.excerpt,
      }));
    });
    for (const c of chunks(rows, 25)) await db.insert(T.posts).values(c);
  }
  result.counts.posts = POSTS.length;

  // ---- downloads -----------------------------------------------------------------------------
  if (await empty(T.downloads)) {
    const rows = DOWNLOADS.flatMap((d, i) => (d.sites.length === 3 ? [null] : d.sites.map((s) => siteId[s])).map((sid) => ({
      siteId: sid, slug: d.id, title: d.title, description: d.desc, fileType: d.type, category: d.category, url: d.href ?? null, sizeLabel: d.size ?? null,
      leadGated: false, sortOrder: i, published: !!d.href, // unpublished until a real file is uploaded
    })));
    await db.insert(T.downloads).values(rows);
  }

  // ---- per-site: faqs, testimonials, banners, partner institutes -----------------------------
  for (const { cfg } of SITE_CONFIGS) {
    const sid = siteId[cfg.key];
    const has = async (t: PgTable & { siteId: unknown }) => (await db.select({ n: count() }).from(t).where(eq((t as unknown as { siteId: never }).siteId, sid as never)))[0].n > 0;
    if (!(await has(T.faqs))) {
      const items = getFaqs(cfg.key);
      if (items.length) await db.insert(T.faqs).values(items.map((f, i) => ({ siteId: sid, category: f.cat, question: f.q, answer: f.a, sortOrder: i })));
    }
    if (!(await has(T.testimonials)) && cfg.home.testimonials.length) {
      await db.insert(T.testimonials).values(cfg.home.testimonials.map((t, i) => ({ siteId: sid, name: t.name, role: t.role, text: t.text, rating: t.rating ?? null, isPlaceholder: !!t.todo, sortOrder: i, published: !t.todo })));
    }
    // banners: insert missing slides; fill in images on untouched rows (no imageUrl/imageKey/mobileImageUrl); never overwrite admin-set images
    const existing = await db.select().from(T.banners).where(and(eq(T.banners.siteId, sid), isNull(T.banners.deletedAt)));
    for (const [i, b] of cfg.home.banners.entries()) {
      const hasImg = !!(b.image || b.mobileImage);
      const row = existing.find((r) => r.sortOrder === i);
      if (!row) {
        await db.insert(T.banners).values({ siteId: sid, imageUrl: b.image ?? null, mobileImageUrl: b.mobileImage ?? null, alt: b.alt, title: hasImg ? null : b.title ?? null, subtitle: hasImg ? null : b.subtitle ?? null, tone: b.tone ?? null, href: b.href, cta: b.cta ?? null, sortOrder: i });
      } else if (hasImg && !row.imageUrl && !row.imageKey && !row.mobileImageUrl && !row.mobileImageKey) {
        await db.update(T.banners).set({ imageUrl: b.image ?? null, mobileImageUrl: b.mobileImage ?? null, alt: b.alt, title: null, subtitle: null, href: b.href, cta: b.cta ?? null, updatedAt: new Date() }).where(eq(T.banners.id, row.id));
      }
    }
    const partners = cfg.home.participatingInstitutes ?? [];
    if (!(await has(T.partnerInstitutes)) && partners.length) {
      await db.insert(T.partnerInstitutes).values(partners.map((p, i) => ({ siteId: sid, name: p.name, slug: p.slug, logoUrl: p.logo ?? null, url: p.url ?? null, city: p.city ?? null, sortOrder: i })));
    }
  }

  // ---- countdowns (one home strip per site from the static config; skipped when the site already has one) -------
  for (const { cfg } of SITE_CONFIGS) {
    const cd = cfg.home.countdown;
    if (!cd.date) continue;
    const exists = (await db.select({ n: count() }).from(T.countdowns).where(and(eq(T.countdowns.siteId, siteId[cfg.key]), eq(T.countdowns.placement, "home_strip"), isNull(T.countdowns.deletedAt))))[0].n > 0;
    if (!exists) await db.insert(T.countdowns).values({ siteId: siteId[cfg.key], label: cd.label, subtitle: cd.text, targetAt: new Date(cd.date), linkUrl: cd.cta.href, ctaLabel: cd.cta.label, placement: "home_strip", priority: 10 });
  }

  // ---- legal pages (dummy text from src/data/legal.ts until the client supplies final wording) -------------------
  const LEGAL_KINDS: LegalKind[] = ["privacy-policy", "terms-and-conditions", "refund-policy", "disclaimer"];
  for (const { cfg } of SITE_CONFIGS) {
    for (const kind of LEGAL_KINDS) {
      const doc = getLegal(cfg, kind);
      const [page] = await db.insert(T.legalPages).values({ siteId: siteId[cfg.key], slug: kind, title: doc.title, description: doc.description, body: doc.sections, version: 1 })
        .onConflictDoNothing().returning({ id: T.legalPages.id });
      if (page) await db.insert(T.legalPageVersions).values({ pageId: page.id, version: 1, title: doc.title, body: doc.sections, note: "Seeded from src/data/legal.ts" }).onConflictDoNothing();
    }
  }

  // sanity: faq/testimonial counts for the log
  for (const [k, t] of [["faqs", T.faqs], ["testimonials", T.testimonials], ["banners", T.banners], ["partner_institutes", T.partnerInstitutes], ["notices", T.notices], ["downloads", T.downloads], ["countdowns", T.countdowns], ["legal_pages", T.legalPages], ["courses", T.courses], ["departments", T.departments]] as const) {
    result.counts[k] = (await db.select({ n: count() }).from(t))[0].n;
  }
  return result;
}

if (require.main === module) {
  loadEnv();
  seed()
    .then(async (r) => {
      console.log("[seed] done", JSON.stringify(r.counts));
      console.log(`[seed] super admin: ${r.adminEmail}`);
      if (r.generatedPassword) console.log(`[seed] generated DEV password (shown once): ${r.generatedPassword}`);
      const { closeDb } = await import("../src/server/db/client");
      await closeDb();
    })
    .catch((e) => { console.error("[seed] failed:", e instanceof Error ? e.message : e); process.exit(1); });
}
