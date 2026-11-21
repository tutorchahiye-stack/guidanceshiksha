/**
 * Analytics hook. `track("lead_submit", { source })` pushes to whatever is present on the page:
 * `dataLayer` (GTM), `gtag` (GA4) and `fbq` (Meta Pixel). Safe on the server and when nothing is installed.
 * Events used by the site: lead_submit, register_click, whatsapp_click, download.
 */
type Params = Record<string, string | number | boolean | undefined>;
type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };

const FB_STANDARD: Record<string, string> = { lead_submit: "Lead", register_click: "InitiateCheckout", download: "Lead" };

export function track(event: string, params: Params = {}): void {
  if (typeof window === "undefined") return;
  try {
    const w = window as W;
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined));
    if (Array.isArray(w.dataLayer)) w.dataLayer.push({ event, ...clean });
    if (typeof w.gtag === "function") w.gtag("event", event, clean);
    if (typeof w.fbq === "function") {
      const std = FB_STANDARD[event];
      if (std) w.fbq("track", std, clean); else w.fbq("trackCustom", event, clean);
    }
  } catch { /* analytics must never break the page */ }
}
