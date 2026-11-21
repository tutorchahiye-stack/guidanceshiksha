import { z } from "zod";
import { route, ApiResult } from "@/server/api";
import { getNotices } from "@/server/content/notices";
import type { SiteKey } from "@/server/db/enums";

const query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20), offset: z.coerce.number().int().min(0).default(0),
  category: z.string().max(30).optional(), source: z.string().max(40).optional(),
});
const CACHE = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600", Vary: "Host, x-site" };

/** GET /api/public/notices?limit=20&category=Admission&source=IPU -> pinned first, then newest. DB notices merged with live IPU/NTA items. */
export const GET = route({ query }, async ({ query, site }) => {
  const all = (await getNotices(site.key as SiteKey)).filter((n) => (!query.category || n.category === query.category) && (!query.source || n.source === query.source));
  const items = all.slice(query.offset, query.offset + query.limit);
  return new ApiResult(items, { meta: { total: all.length, limit: query.limit, offset: query.offset, hasMore: query.offset + items.length < all.length }, headers: CACHE });
});
