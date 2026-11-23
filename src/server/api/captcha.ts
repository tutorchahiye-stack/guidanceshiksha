import { ApiError } from "./errors";

/**
 * Optional bot protection hook (Cloudflare Turnstile). Inactive until TURNSTILE_SECRET_KEY is set.
 *  - token present  -> verified with Cloudflare; failure = 400.
 *  - token missing  -> allowed, unless TURNSTILE_ENFORCE=1 (set that only after the widget is added to the public forms).
 * Network errors fail open (a Cloudflare outage must not stop lead capture); the per-IP / per-mobile rate limits still apply.
 */
export async function verifyCaptcha(token: string | undefined, ip: string): Promise<void> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return;
  if (!token) {
    if (process.env.TURNSTILE_ENFORCE === "1") throw new ApiError(400, "BAD_REQUEST", "Please complete the verification and try again");
    return;
  }
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token.slice(0, 2048), ...(ip !== "unknown" ? { remoteip: ip } : {}) }), signal: AbortSignal.timeout(4000),
    });
    const j = (await res.json()) as { success?: boolean };
    if (!j.success) throw new ApiError(400, "BAD_REQUEST", "Verification failed. Please try again");
  } catch (e) {
    if (e instanceof ApiError) throw e;
    console.error("[captcha] verification unavailable, failing open");
  }
}
