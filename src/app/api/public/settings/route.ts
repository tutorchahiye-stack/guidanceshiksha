import { route, ApiResult } from "@/server/api";
import { getSiteSettings } from "@/server/content/settings";
import type { SiteKey } from "@/server/db/enums";

const CACHE = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600", Vary: "Host, x-site" };

/** GET /api/public/settings -> public site settings (contact, WhatsApp, countdown, social, SEO, theme, enabled features). */
export const GET = route({}, async ({ site }) => {
  const s = await getSiteSettings(site.key as SiteKey);
  return new ApiResult({ site: { key: site.key, name: site.name, shortName: site.shortName, tagline: site.tagline, domain: site.domain }, ...s }, { headers: CACHE });
});
