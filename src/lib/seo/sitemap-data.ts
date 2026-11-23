import { db } from "@/server/db/client";
import { colleges as collegesTbl, exams as examsTbl, posts as postsTbl } from "@/server/db/schema";
import { getAllColleges, getExams } from "@/server/content/directory";
import { getPosts } from "@/server/content/site-content";
import { getSeoLandingPaths } from "@/lib/seo/landing";
import type { SiteConfig } from "@/sites/types";
import { absoluteUrl, canonicalPath } from "./urls";
import { getSeoConfig } from "@/server/content/seo-config";

export type SitemapEntry = { url: string; lastModified?: Date; changeFrequency: "daily" | "weekly" | "monthly" | "yearly"; priority: number };
/** Google's hard limit is 50,000 URLs / 50 MB per file; we split well before that. */
export const SITEMAP_CHUNK = 5000;

type R = { path: string; priority: number; freq?: SitemapEntry["changeFrequency"] };
const COMMON: R[] = [
  { path: "/", priority: 1, freq: "weekly" },
  { path: "/about", priority: 0.7, freq: "monthly" },
  { path: "/colleges", priority: 0.9, freq: "weekly" },
  { path: "/courses", priority: 0.8, freq: "monthly" },
  { path: "/exams", priority: 0.8, freq: "monthly" },
  { path: "/notices", priority: 0.8, freq: "daily" },
  { path: "/news", priority: 0.7, freq: "weekly" },
  { path: "/scholarships", priority: 0.7, freq: "monthly" },
  { path: "/admission", priority: 0.7, freq: "monthly" },
  { path: "/admission/process", priority: 0.6, freq: "monthly" },
  { path: "/admission/instructions", priority: 0.6, freq: "monthly" },
  { path: "/admission/fee-structure", priority: 0.5, freq: "monthly" },
  { path: "/faq", priority: 0.6, freq: "monthly" },
  { path: "/downloads", priority: 0.5, freq: "monthly" },
  { path: "/contact", priority: 0.6, freq: "yearly" },
  { path: "/privacy-policy", priority: 0.2, freq: "yearly" },
  { path: "/terms-and-conditions", priority: 0.2, freq: "yearly" },
  { path: "/refund-policy", priority: 0.2, freq: "yearly" },
  { path: "/disclaimer", priority: 0.2, freq: "yearly" },
];
/** Only the scholarship-test sites (jee / cuet) serve these (requireScholarshipSite). */
const SCHOLARSHIP_ONLY: R[] = [
  { path: "/benefits", priority: 0.6, freq: "monthly" },
  { path: "/eligibility", priority: 0.7, freq: "monthly" },
  { path: "/participating-institutes", priority: 0.6, freq: "monthly" },
  { path: "/portal/syllabus", priority: 0.7, freq: "monthly" },
  { path: "/portal/scholarship", priority: 0.7, freq: "monthly" },
];

async function lastModMap(): Promise<{ colleges: Map<string, Date>; exams: Map<string, Date>; posts: Map<string, Date> }> {
  const out = { colleges: new Map<string, Date>(), exams: new Map<string, Date>(), posts: new Map<string, Date>() };
  try {
    for (const r of await db.select({ slug: collegesTbl.slug, at: collegesTbl.updatedAt }).from(collegesTbl)) out.colleges.set(r.slug, r.at);
    for (const r of await db.select({ slug: examsTbl.slug, at: examsTbl.updatedAt }).from(examsTbl)) out.exams.set(r.slug, r.at);
    for (const r of await db.select({ slug: postsTbl.slug, at: postsTbl.updatedAt }).from(postsTbl)) {
      const prev = out.posts.get(r.slug);
      if (!prev || prev < r.at) out.posts.set(r.slug, r.at);
    }
  } catch {
    /* DB empty/unreachable: static content has no real modification times, so lastmod is simply omitted */
  }
  return out;
}

const safe = async <T>(p: Promise<T>, fb: T): Promise<T> => {
  try { return await p; } catch { return fb; }
};

/** Every indexable URL of the site: static routes + DB colleges/exams/posts + programmatic landing pages. Deduplicated. */
export async function collectSitemapEntries(site: SiteConfig): Promise<SitemapEntry[]> {
  const [seoCfg, mods, colleges, exams, posts, landing] = await Promise.all([
    safe(getSeoConfig(site.key), null),
    lastModMap(),
    safe(getAllColleges(), []),
    safe(getExams(), []),
    safe(getPosts(site.key), []),
    safe(getSeoLandingPaths(site.key), []),
  ]);
  const seen = new Set<string>();
  const out: SitemapEntry[] = [];
  const add = (path: string, priority: number, changeFrequency: SitemapEntry["changeFrequency"], lastModified?: Date) => {
    if (seoCfg?.pages[canonicalPath(path).toLowerCase()]?.noindex) return; // hidden from search in Admin > SEO > Pages
    const url = absoluteUrl(site, path);
    if (seen.has(url)) return;
    seen.add(url);
    out.push({ url, priority, changeFrequency, ...(lastModified ? { lastModified } : {}) });
  };

  const isGuidance = site.key === "guidance";
  // Directories (colleges/courses/exams) are only indexed on the Guidance domain (see buildMetadata): keep them out of jee/cuet sitemaps.
  const SHARED = /^\/(colleges|courses|exams)$/;
  for (const r of isGuidance ? COMMON : [...COMMON, ...SCHOLARSHIP_ONLY].filter((x) => !SHARED.test(x.path))) add(r.path, r.priority, r.freq ?? "monthly");
  if (isGuidance) for (const c of colleges) add(`/colleges/${c.slug}`, 0.8, "monthly", mods.colleges.get(c.slug));
  if (isGuidance) for (const e of exams) add(`/exams/${e.slug}`, 0.7, "monthly", mods.exams.get(e.slug));
  for (const p of posts) add(`/news/${p.slug}`, 0.6, "monthly", mods.posts.get(p.slug) ?? (Date.parse(p.date) ? new Date(p.date) : undefined));
  for (const l of landing) add(l.path, l.priority ?? 0.7, l.changeFrequency ?? "monthly", l.lastModified);
  return out;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function urlsetXml(entries: SitemapEntry[]): string {
  const body = entries
    .map((e) => `<url><loc>${esc(e.url)}</loc>${e.lastModified ? `<lastmod>${e.lastModified.toISOString()}</lastmod>` : ""}<changefreq>${e.changeFrequency}</changefreq><priority>${e.priority.toFixed(1)}</priority></url>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`;
}

export function sitemapIndexXml(locs: { url: string; lastModified?: Date }[]): string {
  const body = locs.map((l) => `<sitemap><loc>${esc(l.url)}</loc>${l.lastModified ? `<lastmod>${l.lastModified.toISOString()}</lastmod>` : ""}</sitemap>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>`;
}

export const XML_HEADERS = { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400", Vary: "Host" };
