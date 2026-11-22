import { revalidatePath, revalidateTag } from "next/cache";
import { SITE_KEYS } from "../db/enums";
import { allContentTags, isGlobalEntity, tagsFor, type ContentEntity } from "./tags";
import type { SiteKey } from "../db/enums";

function safe(fn: () => void) {
  try { fn(); } catch { /* outside a Next request (scripts/tests): nothing to revalidate */ }
}

/**
 * Public pages are static per site (ISR) under /sites/<key>/... (the middleware rewrites the real URL to that path).
 * Tags (unstable_cache, see ./cache.ts) are the primary invalidation; these paths are a belt-and-braces fallback for pages
 * whose data may come through a route not covered by a tag. Only the pages that show the entity are listed.
 */
const PAGES: Record<ContentEntity, { page?: string[]; layout?: boolean }> = {
  settings: { layout: true }, // header/footer/theme/analytics live in the site root layout
  banners: { page: ["", "/scholarships"] },
  notices: { page: ["", "/notices"] },
  posts: { page: ["", "/news", "/news/[slug]", "/guides"] },
  faqs: { page: ["", "/faq"] },
  downloads: { page: ["", "/downloads"] },
  testimonials: { page: [""] },
  partners: { page: ["", "/participating-institutes"] },
  countdowns: { page: [""] },
  legal: { page: ["/privacy-policy", "/terms-and-conditions", "/refund-policy", "/disclaimer"] },
  geo: { page: ["", "/colleges"] },
  colleges: { page: ["", "/colleges", "/colleges/[slug]", "/colleges/city/[city]", "/colleges/course/[course]", "/colleges/course/[course]/[city]", "/courses"] },
  courses: { page: ["", "/colleges", "/courses", "/colleges/course/[course]", "/colleges/course/[course]/[city]"] },
  exams: { page: ["", "/exams", "/exams/[slug]", "/courses"] },
};

function safeRevalidate(tags: string[], entity?: ContentEntity, siteKey?: SiteKey | string | null): string[] {
  for (const t of tags) safe(() => revalidateTag(t));
  if (entity) {
    const keys: readonly string[] = isGlobalEntity(entity) || !siteKey ? SITE_KEYS : [siteKey];
    const spec = PAGES[entity];
    for (const k of keys) {
      if (spec.layout) safe(() => revalidatePath(`/sites/${k}`, "layout"));
      for (const p of spec.page ?? []) safe(() => revalidatePath(`/sites/${k}${p}`, "page"));
    }
  }
  return tags;
}

/** Call from admin mutations: `revalidateContent("notices", row.siteId ? siteKeyOf(row.siteId) : null)`. Returns the tags hit. */
export const revalidateContent = (entity: ContentEntity, siteKey?: SiteKey | string | null): string[] => safeRevalidate(tagsFor(entity, siteKey), entity, siteKey);
export const revalidateAllContent = (): string[] => {
  const tags = safeRevalidate(allContentTags());
  for (const k of SITE_KEYS) safe(() => revalidatePath(`/sites/${k}`, "layout"));
  return tags;
};
