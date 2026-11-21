import type { SiteConfig } from "@/sites/types";

const DESC_MAX = 160;

/** `https://<site.domain>`: always the NEW production domain of the site, never the host being served. */
export const siteOrigin = (site: SiteConfig): string => `https://${site.domain.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;

/** Normalise to a canonical path: no query/hash, single leading slash, no trailing slash (except root). */
export function canonicalPath(path = "/"): string {
  let p = path.split(/[?#]/)[0].trim();
  if (/^https?:\/\//i.test(p)) {
    try { p = new URL(p).pathname; } catch { p = "/"; }
  }
  p = "/" + p.replace(/^\/+/, "");
  p = p.replace(/\/{2,}/g, "/");
  return p.length > 1 ? p.replace(/\/+$/, "") : "/";
}

/** Absolute URL on the site's production domain. Absolute inputs are returned unchanged. */
export function absoluteUrl(site: SiteConfig, path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const c = canonicalPath(path);
  return c === "/" ? `${siteOrigin(site)}/` : `${siteOrigin(site)}${c}`;
}

/** Collapse whitespace and cut to <= 160 chars on a word boundary. Never pads. */
export function clampDescription(text: string | undefined, max = DESC_MAX): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.-]+$/, "")}…`;
}

