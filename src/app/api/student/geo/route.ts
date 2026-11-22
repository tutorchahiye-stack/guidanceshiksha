import { z } from "zod";
import { ApiResult, route } from "@/server/api";
import { getCities, getPincodeLookup, getStates } from "@/server/content/catalog";

const CACHE = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
const query = z.object({
  /** states | cities | pincode */
  kind: z.enum(["states", "cities", "pincode"]),
  state: z.string().max(80).optional(),
  pincode: z.string().regex(/^\d{6}$/).optional(),
});

/** Registration address dropdowns from the geo tables: states, cities of a state (slug), or a 6-digit pincode lookup (state, city, localities). */
export const GET = route({ query }, async ({ query: q }): Promise<ApiResult<unknown>> => {
  if (q.kind === "states") return new ApiResult((await getStates()).map((s) => ({ slug: s.slug, name: s.name })), { headers: CACHE });
  if (q.kind === "cities") return new ApiResult((await getCities({ state: q.state })).map((c) => ({ name: c.name, state: c.state, kind: c.kind })), { headers: CACHE });
  const info = q.pincode ? await getPincodeLookup(q.pincode) : null;
  return new ApiResult(info ? { pincode: info.pincode, state: info.state, district: info.district ?? null, city: info.city ?? null, areas: info.areas.slice(0, 40), offices: info.offices.slice(0, 20).map((o) => o.name) } : null, { headers: CACHE });
});
