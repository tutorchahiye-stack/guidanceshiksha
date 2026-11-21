import { z } from "zod";
import { route, ApiResult } from "@/server/api";
import { getColleges } from "@/server/content/directory";

const CACHE = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600", Vary: "Host, x-site" };
const query = z.object({
  group: z.string().max(30).optional(), city: z.string().max(60).optional(), state: z.string().max(60).optional(), dept: z.string().max(80).optional(),
  level: z.string().max(20).optional(), ownership: z.string().max(20).optional(), course: z.string().max(80).optional(), q: z.string().max(80).optional(),
  maxFee: z.coerce.number().int().min(0).optional(), verified: z.enum(["1", "true"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(24), offset: z.coerce.number().int().min(0).default(0),
});

/** GET /api/public/colleges?group=ipu&dept=law&q=...&limit=24&offset=0 -> { items: CollegeListItem[] } + meta { total, limit, offset }. */
export const GET = route({ query }, async ({ query }) => {
  const { limit, offset, verified, ...f } = query;
  const { items, total } = await getColleges({ ...f, verified: !!verified }, { limit, offset });
  return new ApiResult(items, { meta: { total, limit, offset, hasMore: offset + items.length < total }, headers: CACHE });
});

