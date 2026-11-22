/** SEO / extra fields of a post (meta title + description, canonical, OG image, schema type, tags, noindex, author). DB first; null when there is no row. */
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { posts } from "../db/schema";
import type { SiteKey } from "../db/enums";
import { cached, orFallback } from "./cache";
import { siteTag } from "./tags";
import { forSite, iso, siteIdOf } from "./scope";
import { assetUrl } from "./settings";

export type PostSeo = {
  seoTitle?: string; seoDescription?: string; canonicalUrl?: string; ogImage?: string; schemaType?: string; tags: string[]; authorName?: string; focusKeyword?: string; noindex: boolean; updatedAt?: string;
};

async function load(key: SiteKey, slug: string): Promise<PostSeo | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(posts).where(and(forSite(posts.siteId, id), eq(posts.slug, slug), isNull(posts.deletedAt)));
  const r = rows.find((x) => x.siteId === id) ?? rows[0];
  if (!r) return null;
  return {
    seoTitle: r.seoTitle ?? undefined, seoDescription: r.seoDescription ?? undefined, canonicalUrl: r.canonicalUrl ?? undefined, ogImage: assetUrl(r.ogImage), schemaType: r.schemaType ?? undefined,
    tags: r.tags ?? [], authorName: r.authorName ?? undefined, focusKeyword: r.focusKeyword ?? undefined, noindex: r.noindex, updatedAt: iso(r.updatedAt),
  };
}

export const getPostSeo = (key: SiteKey, slug: string): Promise<PostSeo> =>
  orFallback<PostSeo>("post-seo", () => cached(["post-seo", key, slug], () => load(key, slug), { tags: [siteTag(key, "posts")] }), () => ({ tags: [], noindex: false }));
