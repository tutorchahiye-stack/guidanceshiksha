import { route, ApiResult } from "@/server/api";
import { getSearchIndex } from "@/server/content/search-index";
import type { SiteKey } from "@/server/db/enums";

const CACHE = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200", Vary: "Host, x-site" };

/** GET /api/public/search-index -> { items: {t,title,sub,url,kw}[] } for the host's site (used by the site-wide search bar). */
export const GET = route({}, async ({ site }) => new ApiResult({ items: await getSearchIndex(site.key as SiteKey) }, { headers: CACHE }));
