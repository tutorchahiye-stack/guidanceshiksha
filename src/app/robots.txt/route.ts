import { getSiteFromRequest } from "@/lib/site";
import { isIndexableHost } from "@/lib/seo/hosts";
import { siteOrigin } from "@/lib/seo/urls";
import { headers } from "next/headers";
import { getSeoConfig } from "@/server/content/seo-config";

export const runtime = "nodejs";
// Host aware (reads the Host header), so it renders per request; the CDN caches per host via the explicit Cache-Control.

const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";
const text = (body: string) => new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": CACHE, Vary: "Host" } });

/** Public, crawlable site on production domains only. Everything else (staging, *.vercel.app, localhost, legacy host) gets Disallow: /. */
export async function GET() {
  const h = await headers();
  if (!isIndexableHost(h.get("x-forwarded-host") ?? h.get("host"))) return text("User-Agent: *\nDisallow: /\n");
  const site = await getSiteFromRequest();
  const origin = siteOrigin(site);
  const extra = (await getSeoConfig(site.key)).defaults.robotsDisallow; // Admin > SEO > Defaults
  const disallow = [
    "/admin", "/api/", "/registration", "/pay",
    // /portal hub + private utility screens. /portal/syllabus and /portal/scholarship stay crawlable.
    "/portal$", "/portal/admit-card", "/portal/result", "/portal/mock-test",
    // faceted / internal-search / dev-override URLs
    "/*?site=", "/*?q=", "/*&q=",
    ...extra,
  ];
  return text(["User-Agent: *", "Allow: /", ...disallow.map((d) => `Disallow: ${d}`), `Host: ${origin}`, `Sitemap: ${origin}/sitemap.xml`, ""].join("\n"));
}
