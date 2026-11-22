import { z } from "zod";
import type { LegalBlock, legalPages } from "../db/schema";

export const STANDARD_LEGAL = [
  { slug: "privacy-policy", title: "Privacy Policy" },
  { slug: "terms-and-conditions", title: "Terms & Conditions" },
  { slug: "refund-policy", title: "Refund & Cancellation Policy" },
  { slug: "disclaimer", title: "Disclaimer" },
] as const;
export const isStandardLegal = (slug: string): boolean => STANDARD_LEGAL.some((s) => s.slug === slug);

/** Text may contain links written as [text](https://...), [text](/path), [mail](mailto:a@b.c) or [call](tel:+91...). Anything else in () is rejected. */
const LINK_RE = /\[([^\]]*)\]\(([^)]*)\)/g;
const safeText = (max: number) => z.string().max(max).refine((s) => {
  for (const m of s.matchAll(LINK_RE)) if (!/^(https?:\/\/[^\s]+|\/[^\s]*|mailto:[^\s]+|tel:[+\d\s-]+)$/i.test(m[2].trim())) return false;
  return !/<\s*script|javascript:/i.test(s);
}, "A link is not valid. Links must start with https://, /, mailto: or tel:");

export const legalBlock: z.ZodType<LegalBlock> = z.object({
  h: z.string().trim().max(200).optional(),
  p: z.array(safeText(5000)).max(30).optional(),
  list: z.array(safeText(1000)).max(60).optional(),
});
export const legalBody = z.array(legalBlock).max(120);

/** Drops empty paragraphs/items and blocks with nothing in them. */
export function cleanBlocks(blocks: LegalBlock[]): LegalBlock[] {
  return blocks
    .map((b) => ({
      ...(b.h?.trim() ? { h: b.h.trim() } : {}),
      ...(b.p?.some((x) => x.trim()) ? { p: b.p.map((x) => x.trim()).filter(Boolean) } : {}),
      ...(b.list?.some((x) => x.trim()) ? { list: b.list.map((x) => x.trim()).filter(Boolean) } : {}),
    }))
    .filter((b) => b.h || b.p || b.list);
}

export const slugField = z.string().trim().toLowerCase().min(3).max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes (for example cookie-policy)");

type Row = typeof legalPages.$inferSelect;
export const legalDto = (r: Row) => ({
  id: r.id, siteId: r.siteId, slug: r.slug, title: r.title, description: r.description, body: r.body, version: r.version, published: r.published,
  standard: isStandardLegal(r.slug), effectiveAt: r.effectiveAt?.toISOString() ?? null, updatedAt: r.updatedAt.toISOString(),
});
