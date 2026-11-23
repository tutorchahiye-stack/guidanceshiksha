/** Site-scoped content loaders: banners, posts, faqs, downloads, testimonials, partner institutes. DB first, static fallback. */
import { and, asc, desc, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { banners, downloads, faqs, partnerInstitutes, posts, testimonials } from "../db/schema";
import type { SiteKey } from "../db/enums";
import { getStorageProvider } from "../providers/storage";
import type { Banner, ParticipatingInstitute, Testimonial } from "@/sites/types";
import { postsForSite, getPost as staticPost, type Post } from "@/data/posts";
import { getFaqs as staticFaqs, FAQ_CATEGORIES, type FaqCategory, type FaqItem } from "@/data/faqs";
import { getDownloads as staticDownloads, type FileType } from "@/data/downloads";
import { cached, orFallback } from "./cache";
import { siteTag } from "./tags";
import { SITES_STATIC, forSite, iso, isoDate, siteIdOf } from "./scope";

const ALL_SITES: SiteKey[] = ["guidance", "jee", "cuet"];
const publicUrl = (key?: string | null): string | undefined => {
  try { return key ? getStorageProvider().publicUrl("public", key) : undefined; } catch { return undefined; }
};
/** Keep this site's own row when a shared (site_id NULL) row has the same key. */
function dedupe<T extends { siteId: string | null }>(rows: T[], keyOf: (r: T) => string): T[] {
  const m = new Map<string, T>();
  for (const r of rows) {
    const k = keyOf(r);
    const cur = m.get(k);
    if (!cur || (cur.siteId === null && r.siteId !== null)) m.set(k, r);
  }
  return [...m.values()];
}
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ------------------------------------------------------------------------------------------------ banners
type BannerRow = Banner & { startsAt?: string; endsAt?: string };

async function loadBanners(key: SiteKey): Promise<BannerRow[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(banners).where(and(forSite(banners.siteId, id), isNull(banners.deletedAt))).orderBy(asc(banners.sortOrder));
  if (!rows.length) return null;
  return rows.filter((r) => r.active).map((r) => ({
    image: r.imageUrl ?? publicUrl(r.imageKey), mobileImage: r.mobileImageUrl ?? publicUrl(r.mobileImageKey), alt: r.alt, href: r.href, cta: r.cta ?? undefined, title: r.title ?? undefined, subtitle: r.subtitle ?? undefined,
    tone: (r.tone as Banner["tone"]) ?? undefined, startsAt: iso(r.startsAt), endsAt: iso(r.endsAt),
  }));
}
/** Active banners inside their start/end window (tag `site:<key>:banners`). */
/** Old banner files were replaced by the light 1920x480 / 800x800 set: rows saved in the DB with the old paths keep working. */
const NEW_BANNER = { guidance: "Guidance_Shiksha", jee: "JEE_Scholarship", cuet: "CUET_Scholarship" } as const;
function modernBannerPath(url: string | undefined): string | undefined {
  const m = url?.match(/^\/banners\/(guidance|jee|cuet)_banners\/\1-banner-(\d)-(desktop|mobile)\.webp$/);
  if (!m) return url;
  const [, site, n, kind] = m;
  return `/banners/${site}_banners/${NEW_BANNER[site as keyof typeof NEW_BANNER]}_${n}_${kind}_${kind === "desktop" ? "1920x480" : "800x800"}.webp`;
}
export async function getBanners(key: SiteKey): Promise<Banner[]> {
  const rows = await orFallback<BannerRow[]>("banners", () => cached(["banners", key], () => loadBanners(key), { tags: [siteTag(key, "banners")] }), () => SITES_STATIC[key].home.banners);
  const now = Date.now();
  return rows
    .filter((b) => (!b.startsAt || Date.parse(b.startsAt) <= now) && (!b.endsAt || Date.parse(b.endsAt) >= now))
    .map((b) => { const { startsAt: _s, endsAt: _e, ...rest } = b; return { ...rest, image: modernBannerPath(rest.image), mobileImage: modernBannerPath(rest.mobileImage) }; });
}

// ------------------------------------------------------------------------------------------------ posts
type PostRow = typeof posts.$inferSelect;
const toPost = (r: PostRow, key: SiteKey): Post => ({
  slug: r.slug, type: r.type, title: r.title, excerpt: r.excerpt ?? "", date: isoDate(r.publishedAt ?? r.createdAt),
  category: (r.category ?? "Admission Guide") as Post["category"], sites: r.siteId ? [key] : ALL_SITES, readMins: r.readMins ?? 3, body: r.body,
});

async function loadPosts(key: SiteKey): Promise<Post[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(posts).where(and(forSite(posts.siteId, id), isNull(posts.deletedAt))).orderBy(desc(posts.publishedAt));
  if (!rows.length) return null;
  const now = Date.now();
  return dedupe(rows.filter((r) => r.status === "published" && (!r.publishedAt || r.publishedAt.getTime() <= now)), (r) => r.slug)
    .map((r) => toPost(r, key))
    .sort((a, b) => b.date.localeCompare(a.date));
}
const dbPosts = (key: SiteKey) => cached(["posts", key], () => loadPosts(key), { tags: [siteTag(key, "posts")] });

/** Published news/blog posts for a site, newest first (tag `site:<key>:posts`). */
export async function getPosts(key: SiteKey, type?: "news" | "blog", limit?: number): Promise<Post[]> {
  const all = await orFallback("posts", () => dbPosts(key), () => postsForSite(key));
  const list = type ? all.filter((p) => p.type === type) : all;
  return limit ? list.slice(0, limit) : list;
}
export async function getPost(key: SiteKey, slug: string): Promise<Post | undefined> {
  let fromDb: Post[] | null = null;
  try { fromDb = await dbPosts(key); } catch { fromDb = null; }
  if (fromDb) return fromDb.find((p) => p.slug === slug);
  const st = staticPost(slug);
  return st && st.sites.includes(key) ? st : undefined;
}
/** Slugs for generateStaticParams (static data only: DB-only posts render on demand). */
export const staticPostSlugs = (key?: SiteKey): string[] => Array.from(new Set((key ? [key] : ALL_SITES).flatMap((k) => postsForSite(k).map((p) => p.slug))));

// ------------------------------------------------------------------------------------------------ faqs
async function loadFaqs(key: SiteKey): Promise<FaqItem[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(faqs).where(and(forSite(faqs.siteId, id), isNull(faqs.deletedAt))).orderBy(asc(faqs.sortOrder));
  if (!rows.length) return null;
  return rows.filter((r) => r.published).map((r) => ({ q: r.question, a: r.answer, cat: r.category as FaqCategory }));
}
/** Published FAQs for a site (tag `site:<key>:faqs`). */
export const getFaqs = (key: SiteKey): Promise<FaqItem[]> =>
  orFallback("faqs", () => cached(["faqs", key], () => loadFaqs(key), { tags: [siteTag(key, "faqs")] }), () => staticFaqs(key));
export async function getFaqCategories(key: SiteKey): Promise<FaqCategory[]> {
  const present = new Set((await getFaqs(key)).map((f) => f.cat));
  const known = FAQ_CATEGORIES.filter((c) => present.has(c));
  return [...known, ...[...present].filter((c) => !known.includes(c))];
}
export const getHomeFaqs = async (key: SiteKey, limit = 6) => (await getFaqs(key)).slice(0, limit).map(({ q, a }) => ({ q, a }));

// ------------------------------------------------------------------------------------------------ downloads
/** Public download card. `href` is only present when the file may be fetched directly; gated/private files go through POST /api/public/downloads/request. */
export type PublicDownload = {
  id: string; title: string; desc: string; type: FileType; category: string; size?: string;
  ready: boolean; href?: string; leadGated: boolean; viaRequest: boolean;
};

async function loadDownloads(key: SiteKey): Promise<PublicDownload[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(downloads).where(and(forSite(downloads.siteId, id), isNull(downloads.deletedAt))).orderBy(asc(downloads.sortOrder));
  const live = dedupe(rows.filter((r) => r.published), (r) => r.slug);
  if (!live.length) return null; // nothing published yet: static "coming soon" cards
  return live.map((r) => {
    const hasFile = !!r.storageKey || !!r.url;
    const privateFile = !!r.storageKey && r.storageBucket === "documents";
    const viaRequest = hasFile && (r.leadGated || privateFile);
    return {
      id: r.slug, title: r.title, desc: r.description ?? "", type: (r.fileType as FileType) ?? "pdf", category: r.category ?? "Guide", size: r.sizeLabel ?? undefined,
      ready: hasFile, leadGated: r.leadGated && hasFile, viaRequest,
      href: hasFile && !viaRequest ? (r.storageKey ? publicUrl(r.storageKey) : r.url ?? undefined) : undefined,
    };
  });
}
export const getDownloads = (key: SiteKey): Promise<PublicDownload[]> =>
  orFallback("downloads", () => cached(["downloads", key], () => loadDownloads(key), { tags: [siteTag(key, "downloads")] }), () =>
    staticDownloads(key).map((d) => ({ id: d.id, title: d.title, desc: d.desc, type: d.type, category: d.category, size: d.size, ready: !!d.href, href: d.href, leadGated: false, viaRequest: false })));

// ------------------------------------------------------------------------------------------------ testimonials
async function loadTestimonials(key: SiteKey): Promise<Testimonial[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(testimonials).where(and(forSite(testimonials.siteId, id), isNull(testimonials.deletedAt))).orderBy(asc(testimonials.sortOrder));
  if (!rows.length) return null;
  return rows.filter((r) => r.published).map((r) => ({ name: r.name, role: r.role ?? "", text: r.text, rating: r.rating ?? undefined, todo: r.isPlaceholder || undefined }));
}
export const getTestimonials = (key: SiteKey): Promise<Testimonial[]> =>
  orFallback("testimonials", () => cached(["testimonials", key], () => loadTestimonials(key), { tags: [siteTag(key, "testimonials")] }), () => SITES_STATIC[key].home.testimonials);

// ------------------------------------------------------------------------------------------------ partner institutes
async function loadPartners(key: SiteKey): Promise<ParticipatingInstitute[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(partnerInstitutes).where(and(forSite(partnerInstitutes.siteId, id), isNull(partnerInstitutes.deletedAt))).orderBy(asc(partnerInstitutes.sortOrder));
  if (!rows.length) return null;
  return rows.filter((r) => r.active).map((r) => ({ name: r.name, slug: r.slug ?? slugOf(r.name), logo: r.logoUrl ?? publicUrl(r.logoKey), url: r.url ?? undefined, city: r.city ?? undefined }));
}
export const getPartnerInstitutes = (key: SiteKey): Promise<ParticipatingInstitute[]> =>
  orFallback("partners", () => cached(["partners", key], () => loadPartners(key), { tags: [siteTag(key, "partners")] }), () => SITES_STATIC[key].home.participatingInstitutes ?? []);
