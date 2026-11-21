import { getSite } from "./site";
import { getSiteConfig } from "@/server/content/settings";
import type { SiteConfig } from "@/sites/types";

/**
 * The active site's config with the DB `site_settings` applied (contact numbers, WhatsApp, social links, countdown
 * date/label/text, theme, SEO defaults). Falls back to the static config when the DB is empty/unreachable.
 * Use this instead of getSite() on pages that show editable contact/countdown data.
 */
export async function getLiveSite(): Promise<SiteConfig> {
  const s = await getSite();
  return getSiteConfig(s.key);
}
