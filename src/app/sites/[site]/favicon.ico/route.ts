import { SITE_KEYS, type SiteParams } from "@/lib/site";
import { getLiveSiteByKey } from "@/lib/content";
import { renderIcon } from "@/lib/seo/brand";

export const runtime = "nodejs";

/** Static per site: rendered once per site at build (cached by the CDN with the long Cache-Control from the brand helpers). */
export function generateStaticParams() {
  return SITE_KEYS.map((site) => ({ site }));
}

/** /favicon.ico fallback for crawlers and old browsers that ignore <link rel="icon">. Serves a 32px PNG (browsers sniff it). Static per site. */
export async function GET(_req: Request, { params }: SiteParams) {
  return renderIcon(await getLiveSiteByKey((await params).site), 32);
}
