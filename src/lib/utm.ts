"use client";
/**
 * First-party attribution (30 days): UTM params, ad click ids, referrer and landing page, with FIRST touch (never replaced
 * inside the 30 days) and LAST touch (replaced by every new campaign link / external referrer).
 * Stored in localStorage and mirrored in a first-party cookie (shared by guidanceshiksha.in sub-domains).
 * `getAttribution()` returns the flat record every lead / draft / registration sends as `utm`:
 *   utm_source, utm_medium, utm_campaign, utm_term, utm_content, gclid, fbclid, msclkid, referrer, landing_page  (last touch)
 *   ft_source, ft_medium, ft_campaign, ft_referrer, ft_landing                                                    (first touch)
 * Also owns the anonymous session id used to merge partial-form drafts.
 */

const TTL_MS = 30 * 86400_000;
const KEY = "gs_attr";
const SID_KEY = "gs_sid";
const CLICK_IDS = ["gclid", "fbclid", "msclkid"] as const;
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|baidu|ecosia|yandex)\./i;

type Touch = Record<string, string> & { at: string };
type Store = { first?: Touch; last?: Touch };
export type Attribution = Record<string, string>;

const cap = (v: string, n = 200) => v.slice(0, n);
const rootHost = (h: string) => h.toLowerCase().split(".").slice(-2).join(".");

function readLs(k: string): string | null { try { return window.localStorage.getItem(k); } catch { return null; } }
function writeLs(k: string, v: string): void { try { window.localStorage.setItem(k, v); } catch { /* blocked */ } }
function getCookie(k: string): string | null {
  try {
    for (const part of document.cookie.split("; ")) {
      const i = part.indexOf("=");
      if (i > 0 && part.slice(0, i) === k) return decodeURIComponent(part.slice(i + 1));
    }
  } catch { /* blocked */ }
  return null;
}
function setCookie(k: string, v: string, days = 30): void {
  try {
    const h = window.location.hostname;
    const domain = h.endsWith("guidanceshiksha.in") ? "; Domain=.guidanceshiksha.in" : "";
    document.cookie = `${k}=${encodeURIComponent(v)}; Max-Age=${days * 86400}; Path=/; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}${domain}`;
  } catch { /* blocked */ }
}

function load(): Store {
  const raw = readLs(KEY) ?? getCookie(KEY);
  if (!raw) return {};
  try {
    const s = JSON.parse(raw) as Store;
    const fresh = (t?: Touch) => (t && Date.now() - new Date(t.at).getTime() < TTL_MS ? t : undefined);
    return { first: fresh(s.first), last: fresh(s.last) };
  } catch { return {}; }
}
function save(s: Store): void {
  const raw = JSON.stringify(s);
  writeLs(KEY, raw);
  if (raw.length < 1800) setCookie(KEY, raw);
}

/** The touch described by the current URL + referrer, or null for a plain direct / internal visit. */
function currentTouch(): Touch | null {
  const sp = new URLSearchParams(window.location.search);
  const t: Record<string, string> = {};
  for (const k of [...UTM_KEYS, ...CLICK_IDS]) { const v = sp.get(k); if (v) t[k] = cap(v); }
  let ref = "";
  try {
    if (document.referrer) {
      const u = new URL(document.referrer);
      if (rootHost(u.hostname) !== rootHost(window.location.hostname)) ref = cap(u.hostname + (u.pathname !== "/" ? u.pathname : ""), 200);
    }
  } catch { /* ignore */ }
  const hasCampaign = Object.keys(t).length > 0;
  if (!hasCampaign && !ref) return null;
  if (!t.utm_source) {
    if (t.gclid) { t.utm_source = "google"; t.utm_medium ||= "cpc"; }
    else if (t.fbclid) { t.utm_source = "facebook"; t.utm_medium ||= "paid_social"; }
    else if (t.msclkid) { t.utm_source = "bing"; t.utm_medium ||= "cpc"; }
    else if (ref) { t.utm_source = ref.split("/")[0].replace(/^www\./, ""); t.utm_medium = SEARCH.test(ref) ? "organic" : "referral"; }
  }
  if (ref) t.referrer = ref;
  t.landing_page = cap(window.location.pathname + (window.location.search ? "?" + window.location.search.slice(1, 150) : ""), 200);
  return { ...t, at: new Date().toISOString() };
}

/** Call on every page load (idempotent per page). Keeps first touch for 30 days, replaces last touch when a new campaign / external referrer arrives. */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  const s = load();
  const touch = currentTouch();
  if (touch) { s.last = touch; if (!s.first) s.first = touch; }
  else if (!s.first) {
    // direct visit: remember the landing page so the lead knows where the journey started
    s.first = { utm_source: "(direct)", utm_medium: "(none)", landing_page: cap(window.location.pathname, 200), at: new Date().toISOString() };
    s.last = s.last ?? s.first;
  }
  save(s);
}

/** Flat attribution record for lead / draft / registration payloads (empty values omitted, <= 30 keys). */
export function getAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  let s = load();
  if (!s.first && !s.last) { captureAttribution(); s = load(); }
  const out: Attribution = {};
  const last = s.last ?? s.first;
  if (last) for (const [k, v] of Object.entries(last)) if (k !== "at" && v) out[k] = v;
  const f = s.first;
  if (f) {
    if (f.utm_source) out.ft_source = f.utm_source;
    if (f.utm_medium) out.ft_medium = f.utm_medium;
    if (f.utm_campaign) out.ft_campaign = f.utm_campaign;
    if (f.referrer) out.ft_referrer = f.referrer;
    if (f.landing_page) out.ft_landing = f.landing_page;
  }
  return out;
}

const newId = (): string => {
  try { if (crypto.randomUUID) return crypto.randomUUID().replace(/-/g, ""); } catch { /* old browser */ }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
};

/** Anonymous browser session id (localStorage + cookie fallback). Drafts of one visitor + form merge under it. */
export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = readLs(SID_KEY) ?? getCookie(SID_KEY);
  if (!id || !/^[\w-]{8,64}$/.test(id)) { id = newId(); writeLs(SID_KEY, id); setCookie(SID_KEY, id); }
  return id;
}
/** Start a fresh session id (after a successful submit, so the next enquiry gets its own draft). */
export function rotateSessionId(): void {
  if (typeof window === "undefined") return;
  const id = newId(); writeLs(SID_KEY, id); setCookie(SID_KEY, id);
}
