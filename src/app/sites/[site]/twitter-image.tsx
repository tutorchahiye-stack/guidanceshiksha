import { SITE_KEYS, type SiteParams } from "@/lib/site";
export const runtime = "nodejs";

/** Static per site: rendered once per site at build (cached by the CDN with the long Cache-Control from the brand helpers). */
export function generateStaticParams() {
  return SITE_KEYS.map((site) => ({ site }));
}
export const alt = "Share card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export { default } from "./opengraph-image";
