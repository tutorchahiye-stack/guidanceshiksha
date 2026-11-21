import type { SiteKey } from "@/sites/types";
import { ADMISSION_GUIDES } from "./guides-admission";
import { CHOICE_GUIDES } from "./guides-choice";
import { EXTRA_BLOCKS } from "./guides-extra";
import { EXTRA_BLOCKS_2 } from "./guides-extra2";
import type { Guide } from "./guide-types";

export type { Guide, GuideBlock } from "./guide-types";

/** Inserts the extra sections before each guide's closing call-to-action block. */
function withExtras(g: Guide): Guide {
  const extra = [...(EXTRA_BLOCKS[g.slug] ?? []), ...(EXTRA_BLOCKS_2[g.slug] ?? [])];
  if (!extra.length) return g;
  const body = [...g.body.slice(0, -1), ...extra, g.body[g.body.length - 1]];
  return { ...g, body };
}

/** Evergreen long-form guides (structured blocks, same shape as posts). */
export const GUIDES: Guide[] = [...ADMISSION_GUIDES, ...CHOICE_GUIDES].map(withExtras);

export const guidesForSite = (key: SiteKey) => GUIDES.filter((g) => g.sites.includes(key));
export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);
