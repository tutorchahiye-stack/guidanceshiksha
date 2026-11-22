/**
 * Pure (edge-safe) host + indexing rules shared by middleware, robots, metadata.
 * Production domains are the ONLY hosts that may be indexed. The legacy guidanceshiksha.com host still resolves to the
 * guidance site (so a preview pointed at it keeps rendering) but is never indexable and never used as a canonical.
 */
export type SeoSiteKey = "guidance" | "jee" | "cuet";

export const PROD_HOSTS: Record<string, SeoSiteKey> = {
  "guidanceshiksha.in": "guidance",
  "jeescholarship.com": "jee",
  "cuetscholarship.com": "cuet",
};
/** Separate, live, older site. Resolves to "guidance" for rendering only; never redirected, never canonical, never indexed from here. */
export const LEGACY_HOSTS: Record<string, SeoSiteKey> = { "guidanceshiksha.com": "guidance" };

/**
 * Staging hosts: resolve to a site for rendering and testing but are NEVER indexable (not in PROD_HOSTS), so they get
 * `Disallow: /` + noindex. Remove an entry once that site's real domain is switched over.
 */
export const STAGING_HOSTS: Record<string, SeoSiteKey> = {
  "jee.guidanceshiksha.in": "jee",
  "cuet.guidanceshiksha.in": "cuet",
};

export const normalizeHost = (h: string | null | undefined): string => (h || "").toLowerCase().split(":")[0].replace(/\.$/, "");
export const stripWww = (h: string): string => h.replace(/^www\./, "");

export function isProdHost(host: string | null | undefined): boolean {
  return stripWww(normalizeHost(host)) in PROD_HOSTS;
}

/** VERCEL_ENV decides when set (only "production" is indexable); otherwise NODE_ENV === "production". */
export function envAllowsIndexing(): boolean {
  // Master switch: nothing is indexable until the owner sets ALLOW_INDEXING=1 (Vercel env var) when ready to go public.
  if (process.env.ALLOW_INDEXING !== "1") return false;
  const v = process.env.VERCEL_ENV;
  if (v) return v === "production";
  return process.env.NODE_ENV === "production";
}

/** True only for a real production domain on a production deployment. */
export function isIndexableHost(host: string | null | undefined): boolean {
  return envAllowsIndexing() && isProdHost(host);
}

/** Paths that must never be indexed (private / transactional / utility screens). */
const PRIVATE_PREFIXES = ["/admin", "/api", "/registration", "/pay", "/portal/admit-card", "/portal/result", "/portal/mock-test"];
export function isPrivatePath(path: string): boolean {
  const p = path.split(/[?#]/)[0].toLowerCase().replace(/\/+$/, "") || "/";
  if (p === "/portal") return true; // hub only; /portal/syllabus and /portal/scholarship are public content
  return PRIVATE_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));
}

export const NOINDEX_VALUE = "noindex, nofollow, noarchive";
