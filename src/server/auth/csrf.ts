import { env } from "../env";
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
