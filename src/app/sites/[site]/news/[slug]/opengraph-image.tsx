import { getLiveSiteByKey } from "@/lib/content";
import { renderOg } from "@/lib/seo/brand";
import { getPost } from "@/server/content/site-content";

export const runtime = "nodejs";
export const alt = "Article";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Per-article share card: headline, category, date and reading time. */
export default async function Image({ params }: { params: Promise<{ site: string; slug: string }> }) {
  const { slug } = await params;
  const site = await getLiveSiteByKey((await params).site);
  const p = await getPost(site.key, slug);
  if (!p) return renderOg(site);
  return renderOg(site, { kicker: p.type === "news" ? "News" : "Guide", title: p.title, subtitle: p.excerpt, facts: [p.category, p.date, `${p.readMins} min read`] });
}
