import { SITE_KEYS, type SiteParams } from "@/lib/site";
import { getLiveSiteByKey } from "@/lib/content";
import { renderIcon } from "@/lib/seo/brand";

export const runtime = "nodejs";

/** Static per site: rendered once per site at build (cached by the CDN with the long Cache-Control from the brand helpers). */
export function generateStaticParams() {
  return SITE_KEYS.map((site) => ({ site }));
}
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon({ params }: SiteParams) {
  return renderIcon(await getLiveSiteByKey((await params).site), 180);
}
