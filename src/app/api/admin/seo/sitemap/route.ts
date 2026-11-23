import { route } from "../../_lib/deps";
import { requireSiteFromQuery } from "../../_lib/site";
import { collectSitemapEntries } from "@/lib/seo/sitemap-data";
import { getSeoConfig } from "@/server/content/seo-config";
import { getSiteByKey as staticSite } from "@/lib/site";
import { siteOrigin } from "@/lib/seo/urls";
import { envAllowsIndexing } from "@/lib/seo/hosts";
import type { SiteKey } from "@/server/db/enums";

/** What /sitemap.xml and /robots.txt will publish for the site (same builders as the public routes). */
export const GET = route({ auth: "admin", permission: { feature: "seo", action: "view" } }, async ({ site }) => {
  const s = requireSiteFromQuery(site);
  const cfg = staticSite(s.key);
  const [entries, seo] = await Promise.all([collectSitemapEntries(cfg), getSeoConfig(s.key as SiteKey)]);
  const origin = siteOrigin(cfg);
  const disallow = ["/admin", "/api/", "/registration", "/pay", "/portal$", "/portal/admit-card", "/portal/result", "/portal/mock-test", "/*?site=", "/*?q=", "/*&q=", ...seo.defaults.robotsDisallow];
  const groups: Record<string, number> = {};
  for (const e of entries) {
    const seg = e.url.replace(origin, "").split("/")[1] || "home";
    groups[seg] = (groups[seg] ?? 0) + 1;
  }
  return {
    origin,
    total: entries.length,
    groups,
    sample: entries.slice(0, 200).map((e) => ({ url: e.url, priority: e.priority, freq: e.changeFrequency, lastmod: e.lastModified?.toISOString().slice(0, 10) ?? null })),
    robots: ["User-Agent: *", "Allow: /", ...disallow.map((d) => `Disallow: ${d}`), `Host: ${origin}`, `Sitemap: ${origin}/sitemap.xml`].join("\n"),
    indexingOn: envAllowsIndexing(),
    sitemapUrl: `${origin}/sitemap.xml`,
    ping: [
      { name: "Google Search Console", url: `https://search.google.com/search-console/sitemaps?resource_id=${encodeURIComponent(origin + "/")}`, note: "Google retired the old ping URL. Submit the sitemap once here; Google then re-reads it by itself." },
      { name: "Bing Webmaster Tools", url: "https://www.bing.com/webmasters", note: "Submit once, or use IndexNow for instant updates." },
    ],
  };
});
