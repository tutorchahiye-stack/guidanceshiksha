import { z } from "zod";
import { route, ApiResult } from "@/server/api";
import { getFaqCategories, getFaqs } from "@/server/content/site-content";
import type { SiteKey } from "@/server/db/enums";

const query = z.object({ category: z.string().max(60).optional(), q: z.string().max(80).optional() });
const CACHE = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600", Vary: "Host, x-site" };

/** GET /api/public/faqs?category=Documents&q=fee -> { items: {q,a,cat}[], categories: string[] }. */
export const GET = route({ query }, async ({ query, site }) => {
  const key = site.key as SiteKey;
  const [all, categories] = await Promise.all([getFaqs(key), getFaqCategories(key)]);
  const q = query.q?.trim().toLowerCase();
  const items = all.filter((f) => (!query.category || f.cat === query.category) && (!q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)));
  return new ApiResult({ items, categories }, { headers: CACHE });
});
