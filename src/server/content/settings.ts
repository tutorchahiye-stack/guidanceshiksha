import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { siteSettings } from "../db/schema";
import type { SiteKey } from "../db/enums";
import type { SiteConfig } from "@/sites/types";
import { cached, orFallback } from "./cache";
import { siteTag } from "./tags";
import { SITES_STATIC, iso, siteIdOf } from "./scope";

/** JSON-safe public view of `site_settings` (no internal ids / updatedBy). */
export type PublicSettings = {
  contact: { phones: string[]; emails: string[]; whatsapp: string; offices: { label: string; address: string }[]; hours?: string };
  countdown: { date?: string; label?: string; text?: string };
  social: { name: string; url: string }[];
  theme: SiteConfig["theme"];
  seo: SiteConfig["seo"];
  analytics: { gaId?: string; gtmId?: string; metaPixelId?: string };
  registrationFeePaise: number | null;
  enabledFeatures: Record<string, boolean>;
};

const fromStatic = (key: SiteKey): PublicSettings => {
  const c = SITES_STATIC[key];
  return {
    contact: { phones: c.contact.phones, emails: c.contact.emails, whatsapp: c.contact.whatsapp, offices: c.contact.offices, hours: c.contact.hours },
    countdown: { date: c.home.countdown.date, label: c.home.countdown.label, text: c.home.countdown.text },
    social: c.contact.social, theme: c.theme, seo: c.seo, analytics: {}, registrationFeePaise: null, enabledFeatures: {},
  };
};

async function loadSettings(key: SiteKey): Promise<PublicSettings | null> {
  const id = await siteIdOf(key);
  const [r] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, id)).limit(1);
  if (!r) return null;
  return {
    contact: r.contact, countdown: { date: iso(r.countdownDate), label: r.countdownLabel ?? undefined, text: r.countdownText ?? undefined },
    social: r.social, theme: r.theme, seo: r.seo, analytics: r.analytics, registrationFeePaise: r.registrationFeePaise, enabledFeatures: r.enabledFeatures,
  };
}

/** Site settings from the DB (cached, tag `site:<key>:settings`), static config when missing/unreachable. */
export const getSiteSettings = (key: SiteKey): Promise<PublicSettings> =>
  orFallback("settings", () => cached(["settings", key], () => loadSettings(key), { tags: [siteTag(key, "settings")] }), () => fromStatic(key));

/** Static SiteConfig with DB settings applied (contact, WhatsApp, social, countdown, theme, SEO defaults). */
export function applySettings(cfg: SiteConfig, s: PublicSettings): SiteConfig {
  const social = s.social?.length ? s.social : cfg.contact.social;
  return {
    ...cfg,
    theme: s.theme ?? cfg.theme,
    seo: s.seo ?? cfg.seo,
    contact: { ...cfg.contact, phones: s.contact.phones, emails: s.contact.emails, whatsapp: s.contact.whatsapp, offices: s.contact.offices, hours: s.contact.hours ?? cfg.contact.hours, social },
    home: { ...cfg.home, countdown: { ...cfg.home.countdown, date: s.countdown.date, label: s.countdown.label ?? cfg.home.countdown.label, text: s.countdown.text ?? cfg.home.countdown.text } },
  };
}

/** The site config the public pages should render: static content + DB overrides. Never throws. */
export async function getSiteConfig(key: SiteKey): Promise<SiteConfig> {
  return applySettings(SITES_STATIC[key], await getSiteSettings(key));
}
