import { and, asc, ilike, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, route } from "../../_lib/deps";
import { requireSiteFromQuery } from "../../_lib/site";
import { colleges, courses, exams } from "@/server/db/schema";
import { db } from "@/server/db";
import { getSeoConfig, updateSeoConfig, type PageSeo } from "@/server/content/seo-config";
import { revalidateContent } from "@/server/content/revalidate";
import { STATIC_PAGES } from "@/lib/seo/static-pages";
import { normPath } from "@/lib/seo/redirects";
import type { SiteKey } from "@/server/db/enums";

const KINDS = ["static", "college", "course", "exam"] as const;
const like = (q: string) => "%" + q.replace(/[%_\\]/g, (m) => "\\" + m) + "%";

/** GET ?kind=static|college|course|exam&q= -> pages (path, label, current override). Entities are searched (max 40). */
export const GET = route({ auth: "admin", permission: { feature: "seo", action: "view" }, query: z.object({ kind: z.enum(KINDS).default("static"), q: z.string().max(80).optional() }) }, async ({ query, site }) => {
  const s = requireSiteFromQuery(site);
  const cfg = await getSeoConfig(s.key as SiteKey);
  const q = query.q?.trim();
  type Row = { path: string; label: string; group: string };
  let rows: Row[] = [];
  if (query.kind === "static") {
    rows = STATIC_PAGES.filter((p) => !p.only || p.only.includes(s.key as SiteKey)).filter((p) => !q || (p.label + p.path).toLowerCase().includes(q.toLowerCase()));
  } else if (query.kind === "college") {
    const r = await db.select({ slug: colleges.slug, name: colleges.name, city: colleges.city }).from(colleges).where(and(isNull(colleges.deletedAt), q ? or(ilike(colleges.name, like(q)), ilike(colleges.slug, like(q))) : undefined)).orderBy(asc(colleges.name)).limit(40);
    rows = r.map((c) => ({ path: `/colleges/${c.slug}`, label: c.name, group: c.city ?? "" }));
  } else if (query.kind === "exam") {
    const r = await db.select({ slug: exams.slug, name: exams.name }).from(exams).where(and(isNull(exams.deletedAt), q ? or(ilike(exams.name, like(q)), ilike(exams.slug, like(q))) : undefined)).orderBy(asc(exams.name)).limit(40);
    rows = r.map((e) => ({ path: `/exams/${e.slug}`, label: e.name, group: "Exam" }));
  } else {
    const r = await db.select({ slug: courses.slug, name: courses.name, level: courses.level }).from(courses).where(and(isNull(courses.deletedAt), q ? or(ilike(courses.name, like(q)), ilike(courses.slug, like(q))) : undefined)).orderBy(asc(courses.name)).limit(40);
    rows = r.filter((c) => c.slug).map((c) => ({ path: `/courses/${c.slug}`, label: c.name, group: c.level }));
  }
  const withOverride = rows.map((r) => ({ ...r, seo: cfg.pages[normPath(r.path)] ?? null }));
  // overrides that point at a page not in the current result (e.g. renamed) are listed too, for the static tab only
  return { rows: withOverride, overrides: Object.keys(cfg.pages).length };
});

const pageBody = z.object({
  path: z.string().trim().min(1).max(200),
  title: z.string().trim().max(120).optional(),
  description: z.string().trim().max(320).optional(),
  canonical: z.string().trim().max(300).optional(),
  ogImage: z.string().trim().max(500).optional(),
  keywords: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  noindex: z.boolean().optional(),
  note: z.string().trim().max(200).optional(),
});

export const PUT = route({ auth: "admin", permission: { feature: "seo", action: "edit" }, body: pageBody }, async ({ body, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const path = normPath(body.path);
  if (/^\/(admin|api|_next)(\/|$)/.test(path)) throw badRequest("That path cannot have SEO settings");
  if (body.canonical && !/^(https?:\/\/|\/)/i.test(body.canonical)) throw badRequest("Canonical must start with / or https://");
  const seo: PageSeo = {
    ...(body.title ? { title: body.title } : {}), ...(body.description ? { description: body.description } : {}), ...(body.canonical ? { canonical: body.canonical } : {}),
    ...(body.ogImage ? { ogImage: body.ogImage } : {}), ...(body.keywords?.length ? { keywords: body.keywords } : {}), ...(body.noindex ? { noindex: true } : {}), ...(body.note ? { note: body.note } : {}),
    updatedAt: new Date().toISOString(),
  };
  const empty = Object.keys(seo).length === 1;
  const { before, after } = await updateSeoConfig(s.key as SiteKey, (c) => { if (empty) delete c.pages[path]; else c.pages[path] = seo; return c; }, admin!.userId);
  await audit({ admin, ip, requestId }, { action: "seo.page", entity: "site_settings", siteId: s.id, before: before.pages[path], after: after.pages[path] ?? null });
  revalidateContent("settings", s.key);
  return { path, seo: after.pages[path] ?? null };
});

export const DELETE = route({ auth: "admin", permission: { feature: "seo", action: "edit" }, query: z.object({ path: z.string().max(200) }) }, async ({ query, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const path = normPath(query.path);
  const { before } = await updateSeoConfig(s.key as SiteKey, (c) => { delete c.pages[path]; return c; }, admin!.userId);
  await audit({ admin, ip, requestId }, { action: "seo.page.reset", entity: "site_settings", siteId: s.id, before: before.pages[path], after: null });
  revalidateContent("settings", s.key);
  return { path };
});
