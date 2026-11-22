import { headers } from "next/headers";
import { getSiteFromRequest } from "@/lib/site";
import { isIndexableHost } from "@/lib/seo/hosts";
import { SITEMAP_CHUNK, XML_HEADERS, collectSitemapEntries, sitemapIndexXml, urlsetXml } from "@/lib/seo/sitemap-data";
import { absoluteUrl } from "@/lib/seo/urls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Site-aware sitemap. One <urlset> up to 5,000 URLs; beyond that a <sitemapindex> pointing at
 * /sitemap-chunks/1.xml, /sitemap-chunks/2.xml, ... (each <= 5,000 URLs).
 */
export async function GET() {
  const h = await headers();
  if (!isIndexableHost(h.get("x-forwarded-host") ?? h.get("host"))) {
    return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }
  const site = await getSiteFromRequest();
  const entries = await collectSitemapEntries(site);
  if (entries.length <= SITEMAP_CHUNK) return new Response(urlsetXml(entries), { headers: XML_HEADERS });
  const n = Math.ceil(entries.length / SITEMAP_CHUNK);
  const locs = Array.from({ length: n }, (_, i) => ({ url: absoluteUrl(site, `/sitemap-chunks/${i + 1}.xml`) }));
  return new Response(sitemapIndexXml(locs), { headers: XML_HEADERS });
}
