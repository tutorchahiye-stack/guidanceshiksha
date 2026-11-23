import { isSiteKey } from "@/lib/site";
import { getSeoConfig } from "@/server/content/seo-config";
import type { SiteKey } from "@/server/db/enums";

/** Redirect rules of a site for the middleware (which cannot reach the database). Cached with the site settings tag; the middleware also caches it for ~60s. */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("s") ?? "";
  if (!isSiteKey(key)) return Response.json({ rules: [] });
  const rules = (await getSeoConfig(key as SiteKey)).redirects.filter((r) => r.enabled !== false);
  return Response.json({ rules }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
