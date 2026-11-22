import type { SiteKey } from "@/sites/types";
import { getSiteSettings } from "@/server/content/settings";
import { envAllowsIndexing } from "@/lib/seo/hosts";
import { Analytics } from "./Analytics";

const GA = /^G-[A-Z0-9]{4,20}$/;
const GTM = /^GTM-[A-Z0-9]{4,20}$/;
const PIXEL = /^\d{5,20}$/;

/** DB settings first, then env (per-site suffix, e.g. GA_MEASUREMENT_ID_JEE, then the shared GA_MEASUREMENT_ID). */
const envFor = (name: string, key: SiteKey): string | undefined => process.env[`${name}_${key.toUpperCase()}`]?.trim() || process.env[name]?.trim() || undefined;
const valid = (v: string | undefined, re: RegExp): string | undefined => (v && re.test(v.trim()) ? v.trim() : undefined);

export async function resolveAnalyticsIds(key: SiteKey): Promise<{ gaId?: string; gtmId?: string; pixelId?: string }> {
  let a: { gaId?: string; gtmId?: string; metaPixelId?: string } = {};
  try { a = (await getSiteSettings(key)).analytics ?? {}; } catch { /* env fallback */ }
  return {
    gaId: valid(a.gaId, GA) ?? valid(envFor("GA_MEASUREMENT_ID", key), GA),
    gtmId: valid(a.gtmId, GTM) ?? valid(envFor("GTM_ID", key), GTM),
    pixelId: valid(a.metaPixelId, PIXEL) ?? valid(envFor("META_PIXEL_ID", key), PIXEL),
  };
}

const CONSENT_DEFAULT =
  "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;" +
  "gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});" +
  "try{if(localStorage.getItem('cookie-consent')==='accepted'){gtag('consent','update',{ad_storage:'granted',analytics_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'})}}catch(e){}";

/**
 * Server component for the site root layout (static: no headers()). Emits the Consent Mode v2 "denied" defaults (tiny inline script) and the
 * consent-gated <Analytics/> loader. Renders nothing when no ID is configured or on non-production hosts
 * (set ANALYTICS_ALLOW_NON_PROD=1 to test on a preview deployment).
 */
export async function AnalyticsLoader({ siteKey }: { siteKey: SiteKey }) {
  const allowNonProd = process.env.ANALYTICS_ALLOW_NON_PROD === "1";
  // Static render: the deployment must be a production one; the production-domain check happens client-side (Analytics).
  if (!envAllowsIndexing() && !allowNonProd) return null;
  const ids = await resolveAnalyticsIds(siteKey);
  if (!ids.gaId && !ids.gtmId && !ids.pixelId) return null;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: CONSENT_DEFAULT }} />
      <Analytics {...ids} allowNonProd={allowNonProd} />
    </>
  );
}
