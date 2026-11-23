import "server-only";
import { env, isProd } from "../env";
import { PROD_HOSTS, STAGING_HOSTS } from "../../lib/seo/hosts";
import { ApiError } from "../api/errors";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

function hostOf(u: string): string {
  try { return new URL(u.includes("://") ? u : `https://${u}`).host.toLowerCase(); } catch { return u.toLowerCase(); }
}

/**
 * CSRF defence in depth (cookies are SameSite=Lax already). For mutating methods the Origin (or Referer)
 * host must equal the Host the request arrived at, or be listed in ALLOWED_ORIGINS / NEXT_PUBLIC_APP_URL.
 * Without Origin/Referer the request passes only if Sec-Fetch-Site is same-origin/none or absent
 * (non-browser clients such as webhooks and curl cannot ride a victim's cookies).
 * Throws ApiError(403). Called automatically by route() for mutating methods.
 */
export function assertSameOrigin(req: Request): void {
  if (SAFE.has(req.method.toUpperCase())) return;
  const h = req.headers;
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").toLowerCase();
  const originHeader = h.get("origin") ?? h.get("referer");
  if (originHeader) {
    const oh = hostOf(originHeader);
    const allowed = new Set([host, ...env.allowedOrigins.map(hostOf), ...(env.appUrl ? [hostOf(env.appUrl)] : [])]);
    if (!allowed.has(oh)) throw new ApiError(403, "FORBIDDEN", "Cross-origin request blocked");
    return;
  }
  const sfs = h.get("sec-fetch-site");
  if (sfs && sfs !== "same-origin" && sfs !== "none") throw new ApiError(403, "FORBIDDEN", "Cross-site request blocked");
}

/**
 * Origin to put in emailed links (reset/invite). Never trust a client-supplied Host header for this (host-header poisoning
 * would let an attacker mail victims a reset link to their own domain): prefer NEXT_PUBLIC_APP_URL, else only known hosts.
 */
export function trustedOrigin(req: Request): string {
  if (env.appUrl) return env.appUrl.replace(/\/+$/, "");
  const u = new URL(req.url);
  const h = u.host.toLowerCase();
  const known = new Set([...env.allowedOrigins.map(hostOf), ...Object.keys(PROD_HOSTS), ...Object.keys(STAGING_HOSTS)]);
  if (isProd() && !known.has(h.replace(/^www\./, ""))) throw new ApiError(500, "INTERNAL", "NEXT_PUBLIC_APP_URL is not configured");
  return u.origin;
}
