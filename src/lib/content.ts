import { getSiteByKey, getSiteFromRequest } from "./site";
import { getSiteConfig } from "@/server/content/settings";
import type { SiteConfig } from "@/sites/types";

/**
 * The site's config with the DB `site_settings` applied (contact numbers, WhatsApp, social links, countdown
 * date/label/text, theme, SEO defaults). Falls back to the static config when the DB is empty/unreachable.
 * Cached with the tag `site:<key>:settings` (unstable_cache), so admin edits refresh the ISR pages on demand.
 * Param-based: use this in the public tree with the `[site]` route param.
 */
export async function getLiveSiteByKey(key: string): Promise<SiteConfig> {
  return getSiteConfig(getSiteByKey(key).key);
}

/** Request-based variant for host-aware route handlers only (never in pages/layouts). */
export async function getLiveSiteFromRequest(): Promise<SiteConfig> {
  const s = await getSiteFromRequest();
  return getSiteConfig(s.key);
}
