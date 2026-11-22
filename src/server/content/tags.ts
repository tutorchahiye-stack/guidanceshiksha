/**
 * Cache tag helpers for public content (shared with the admin API so edits can call `revalidateTag`).
 *
 *   site-scoped entity  -> `site:<siteKey>:<entity>`     e.g. site:guidance:notices
 *   shared entity       -> `global:<entity>`             e.g. global:colleges
 *
 * Content rows with `site_id = NULL` are shown on every site, so editing one must revalidate all three site tags:
 * use `tagsFor(entity, null)` / `revalidateContent(entity, null)`.
 * This file is pure (no next/* imports) so scripts and server code can import it freely.
 */
import { SITE_KEYS, type SiteKey } from "../db/enums";

/** Entities whose rows carry a site_id (NULL = all sites). */
export const SITE_ENTITIES = ["settings", "banners", "notices", "posts", "faqs", "downloads", "testimonials", "partners", "countdowns", "legal"] as const;
export type SiteEntity = (typeof SITE_ENTITIES)[number];
/** Shared directory entities (colleges + programmes, departments/courses/categories, exams, geo = states/cities/pincodes). */
export const GLOBAL_ENTITIES = ["colleges", "courses", "exams", "geo"] as const;
export type GlobalEntity = (typeof GLOBAL_ENTITIES)[number];
export type ContentEntity = SiteEntity | GlobalEntity;

export const siteTag = (siteKey: SiteKey | string, entity: SiteEntity): string => `site:${siteKey}:${entity}`;
export const globalTag = (entity: GlobalEntity): string => `global:${entity}`;
export const isGlobalEntity = (e: string): e is GlobalEntity => (GLOBAL_ENTITIES as readonly string[]).includes(e);

/**
 * Tags to revalidate after editing `entity`. For site entities pass the row's site key, or `null`/omit when the
 * row is shared by all sites (site_id NULL) to hit every site. Global entities ignore the site argument.
 */
export function tagsFor(entity: ContentEntity, siteKey?: SiteKey | string | null): string[] {
  if (isGlobalEntity(entity)) return [globalTag(entity)];
  const keys: readonly string[] = siteKey ? [siteKey] : SITE_KEYS;
  return keys.map((k) => siteTag(k, entity));
}

/** Every content tag (e.g. after a bulk import). */
export const allContentTags = (): string[] => [
  ...SITE_KEYS.flatMap((k) => SITE_ENTITIES.map((e) => siteTag(k, e))),
  ...GLOBAL_ENTITIES.map(globalTag),
];
