import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getSite } from "@/lib/site";
import { isIndexableHost } from "@/lib/seo/hosts";
import { siteOrigin } from "@/lib/seo/urls";

/** Public, crawlable site on production domains only. Everything else (staging, *.vercel.app, localhost, legacy host) gets Disallow: /. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  if (!isIndexableHost(h.get("x-forwarded-host") ?? h.get("host"))) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  const s = await getSite();
  const origin = siteOrigin(s);
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin", "/api/", "/registration", "/pay",
          // /portal hub + private utility screens. /portal/syllabus and /portal/scholarship stay crawlable.
          "/portal$", "/portal/admit-card", "/portal/result", "/portal/mock-test",
          // faceted / internal-search / dev-override URLs
          "/*?site=", "/*?q=", "/*&q=",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
