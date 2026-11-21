import type { MetadataRoute } from "next";
import { getLiveSite } from "@/lib/content";

/** Web app manifest, per site (host aware). Icons are generated at /icons/<size> from the brand mark or public/brand. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getLiveSite();
  return {
    id: "/",
    name: s.name,
    short_name: s.name.length <= 14 ? s.name : s.shortName,
    description: s.seo.description,
    start_url: "/?utm_source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "en-IN",
    dir: "ltr",
    categories: ["education"],
    theme_color: s.theme.navy,
    background_color: s.theme.bg,
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
