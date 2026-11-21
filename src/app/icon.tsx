import { getLiveSite } from "@/lib/content";
import { renderIcon } from "@/lib/seo/brand";

export const runtime = "nodejs";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Favicon (32x32) from the site's brand mark, or public/brand/<site>_brand/<site>-icon.webp. */
export default async function Icon() {
  return renderIcon(await getLiveSite(), 32);
}
