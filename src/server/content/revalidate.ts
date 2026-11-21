import { revalidateTag } from "next/cache";
import { allContentTags, tagsFor, type ContentEntity } from "./tags";
import type { SiteKey } from "../db/enums";

function safeRevalidate(tags: string[]): string[] {
  for (const t of tags) {
    try { revalidateTag(t); } catch { /* outside a Next request (scripts/tests): nothing to revalidate */ }
  }
  return tags;
}

/** Call from admin mutations: `revalidateContent("notices", row.siteId ? siteKeyOf(row.siteId) : null)`. Returns the tags hit. */
export const revalidateContent = (entity: ContentEntity, siteKey?: SiteKey | string | null): string[] => safeRevalidate(tagsFor(entity, siteKey));
export const revalidateAllContent = (): string[] => safeRevalidate(allContentTags());
