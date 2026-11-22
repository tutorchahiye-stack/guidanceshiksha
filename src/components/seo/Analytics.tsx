"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
import { isProdHost } from "@/lib/seo/hosts";

const KEY = "cookie-consent";
const GRANTED = { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" };
const DENIED = { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
type G = Window & { gtag?: (...a: unknown[]) => void };

const readConsent = (): string | null => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};

/**
 * Loads GA4 / GTM / Meta Pixel ONLY after the visitor accepts cookies (localStorage "cookie-consent" === "accepted", or the
 * "cookie-consent" document event fired by CookieBanner). Scripts use lazyOnload so they never compete with LCP/INP.
 * Google Consent Mode v2 defaults (all denied) are set by the inline script from <AnalyticsLoader/>.
 * IDs are validated server side; nothing renders when no ID is configured.
 */
export function Analytics({ gaId, gtmId, pixelId, allowNonProd = false }: { gaId?: string; gtmId?: string; pixelId?: string; allowNonProd?: boolean }) {
  const [granted, setGranted] = useState(false);
  // The page HTML is static (CDN cached, shared by every host): the production-domain gate is evaluated in the browser.
  const [hostOk, setHostOk] = useState(false);
  useEffect(() => { setHostOk(allowNonProd || isProdHost(window.location.hostname)); }, [allowNonProd]);

  useEffect(() => {
    const apply = (v: unknown) => {
      const g = window as G;
      if (v === "accepted") {
        g.gtag?.("consent", "update", GRANTED);
        setGranted(true);
      } else if (v === "rejected") {
        g.gtag?.("consent", "update", DENIED);
        setGranted(false);
      }
    };
    apply(readConsent());
    const onEvent = (e: Event) => apply((e as CustomEvent).detail);
    document.addEventListener("cookie-consent", onEvent);
    return () => document.removeEventListener("cookie-consent", onEvent);
  }, []);

  if (!granted || !hostOk) return null;
  return (
    <>
      {gtmId && (
        <Script id="gtm-loader" strategy="lazyOnload">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
        </Script>
      )}
      {gaId && (
        <>
          <Script id="ga4-src" src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="lazyOnload" />
          <Script id="ga4-config" strategy="lazyOnload">
            {`window.gtag('js',new Date());window.gtag('config','${gaId}',{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {pixelId && (
        <Script id="meta-pixel" strategy="lazyOnload">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
