import { headers } from "next/headers";
import { getSiteFromRequest } from "@/lib/site";
import { isIndexableHost } from "@/lib/seo/hosts";
import { SITEMAP_CHUNK, XML_HEADERS, collectSitemapEntries, urlsetXml } from "@/lib/seo/sitemap-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Chunk N (1-based) of the site's sitemap, e.g. /sitemap-chunks/2.xml. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const h = await headers();
  if (!isIndexableHost(h.get("x-forwarded-host") ?? h.get("host"))) return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  const { id } = await ctx.params;
  const n = Number.parseInt(id.replace(/\.xml$/, ""), 10);
  if (!Number.isInteger(n) || n < 1) return new Response("Not found", { status: 404 });
  const site = await getSiteFromRequest();
  const slice = (await collectSitemapEntries(site)).slice((n - 1) * SITEMAP_CHUNK, n * SITEMAP_CHUNK);
  if (!slice.length) return new Response("Not found", { status: 404 });
  return new Response(urlsetXml(slice), { headers: XML_HEADERS });
}
