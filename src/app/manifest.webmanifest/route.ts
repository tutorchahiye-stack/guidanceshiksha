import { getLiveSiteFromRequest } from "@/lib/content";

export const runtime = "nodejs";

/** Web app manifest, per site (host aware; stays at the root, not rewritten). Icons are static per site at /icons/<size>. */
export async function GET() {
  const s = await getLiveSiteFromRequest();
  const body = {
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
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400", Vary: "Host" },
  });
}
