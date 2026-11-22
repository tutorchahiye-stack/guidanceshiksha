import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { siteSettings } from "../db/schema";
import type { SiteKey } from "../db/enums";
import type { SiteConfig } from "@/sites/types";
import { getStorageProvider } from "../providers/storage";
import type { CatalogScope } from "../db/schema";
import { cached, orFallback } from "./cache";
import { defaultCatalogScope } from "./catalog-scope";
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
  /** Logo / icon URLs (site_settings.*_key resolved: "/..." and "https://..." as is, anything else via the public-assets bucket). */
  branding: { logoLight?: string; logoDark?: string; icon?: string; ogImage?: string };
  /** Head-office address line + map (embed URL for an <iframe>, plain link, coordinates). */
  address?: string;
  map: { embedUrl?: string; url?: string; lat?: number; lng?: number };
  officeHours?: string;
  /** YouTube playlist ids shown on the site (see getYoutubeVideos). */
  youtubePlaylistIds: string[];
  /** Departments / levels / course categories this site shows. Empty arrays = no restriction. */
  catalogScope: CatalogScope;
};

/** Storage key or URL -> URL. */
export function assetUrl(key?: string | null): string | undefined {
  if (!key) return undefined;
  if (/^(https?:)?\/\//.test(key) || key.startsWith("/")) return key;
  try { return getStorageProvider().publicUrl("public", key); } catch { return undefined; }
}

const fromStatic = (key: SiteKey): PublicSettings => {
  const c = SITES_STATIC[key];
  return {
    contact: { phones: c.contact.phones, emails: c.contact.emails, whatsapp: c.contact.whatsapp, offices: c.contact.offices, hours: c.contact.hours },
    countdown: { date: c.home.countdown.date, label: c.home.countdown.label, text: c.home.countdown.text },
    social: c.contact.social, theme: c.theme, seo: c.seo, analytics: {}, registrationFeePaise: null, enabledFeatures: {},
    branding: { logoLight: `/brand/${key}_brand/${key}-logo.webp`, logoDark: `/brand/${key}_brand/${key}-logo-white.webp`, icon: `/brand/${key}_brand/${key}-icon.webp`, ogImage: `/brand/${key}_brand/${key}-og.webp` },
    address: c.contact.offices[0]?.address, map: {}, officeHours: c.contact.hours, youtubePlaylistIds: [], catalogScope: defaultCatalogScope(key),
  };
};

async function loadSettings(key: SiteKey): Promise<PublicSettings | null> {
  const id = await siteIdOf(key);
  const [r] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, id)).limit(1);
  if (!r) return null;
  return {
    contact: r.contact, countdown: { date: iso(r.countdownDate), label: r.countdownLabel ?? undefined, text: r.countdownText ?? undefined },
    social: r.social, theme: r.theme, seo: r.seo, analytics: r.analytics, registrationFeePaise: r.registrationFeePaise, enabledFeatures: r.enabledFeatures,
    branding: { logoLight: assetUrl(r.logoLightKey), logoDark: assetUrl(r.logoDarkKey), icon: assetUrl(r.iconKey), ogImage: assetUrl(r.ogImageKey) },
    address: r.address ?? undefined, map: { embedUrl: r.mapEmbedUrl ?? undefined, url: r.mapUrl ?? undefined, lat: r.latitude ?? undefined, lng: r.longitude ?? undefined },
    officeHours: r.officeHours ?? r.contact.hours, youtubePlaylistIds: r.youtubePlaylistIds, catalogScope: r.catalogScope ?? defaultCatalogScope(key),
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
    contact: { ...cfg.contact, phones: s.contact.phones, emails: s.contact.emails, whatsapp: s.contact.whatsapp, offices: s.contact.offices, hours: s.officeHours ?? s.contact.hours ?? cfg.contact.hours, social },
    home: { ...cfg.home, countdown: { ...cfg.home.countdown, date: s.countdown.date, label: s.countdown.label ?? cfg.home.countdown.label, text: s.countdown.text ?? cfg.home.countdown.text } },
  };
}

/** The site config the public pages should render: static content + DB overrides. Never throws. */
export async function getSiteConfig(key: SiteKey): Promise<SiteConfig> {
  return applySettings(SITES_STATIC[key], await getSiteSettings(key));
}
