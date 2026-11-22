import { SITE_KEYS, type SiteParams } from "@/lib/site";
import { getLiveSiteByKey } from "@/lib/content";
import { renderIcon } from "@/lib/seo/brand";

export const runtime = "nodejs";

/** Static per site: rendered once per site at build (cached by the CDN with the long Cache-Control from the brand helpers). */
export function generateStaticParams() {
  return SITE_KEYS.map((site) => ({ site }));
}
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Favicon (32x32) from the site's brand mark, or public/brand/<site>_brand/<site>-icon.webp. */
export default async function Icon({ params }: SiteParams) {
  return renderIcon(await getLiveSiteByKey((await params).site), 32);
}
