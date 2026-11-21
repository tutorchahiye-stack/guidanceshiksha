import { getLiveSite } from "@/lib/content";
import { renderOg } from "@/lib/seo/brand";

export const runtime = "nodejs";
export const alt = "Share card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Site-level share card (host aware). Uses public/brand/<site>_brand/<site>-og.webp when present. */
export default async function Image() {
  return renderOg(await getLiveSite());
}
