import "server-only";
/**
 * Signed session cookies (JWT HS256 via jose). Stateless; revocation via users.token_version.
 * Cookies: `admin_session`, `student_session`: httpOnly, SameSite=Lax, Secure in production, path=/.
 */
import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret, isProd } from "../env";

// __Host- prefix (production): the browser then refuses the cookie unless it is Secure, Path=/ and has no Domain attribute,
// which blocks cookie-tossing from sibling subdomains.
export const ADMIN_COOKIE = isProd() ? "__Host-admin_session" : "admin_session";
export const STUDENT_COOKIE = isProd() ? "__Host-student_session" : "student_session";
/** Admin idle timeout: the cookie lives 2h and is re-issued (sliding) while the admin is active, up to ADMIN_ABSOLUTE_SEC after login. */
export const ADMIN_TTL_SEC = 60 * 60 * 2;
export const ADMIN_ABSOLUTE_SEC = 60 * 60 * 12;
export const STUDENT_TTL_SEC = 60 * 60 * 24 * 7; // 7d

export type SessionKind = "admin" | "student";
export type TokenClaims = { sub: string; kind: SessionKind; tv: number; /** issued-at (s) */ iat?: number; /** original login time (s) */ at?: number };

const key = () => new TextEncoder().encode(getAuthSecret());

export async function signSession(claims: TokenClaims, ttlSec: number): Promise<string> {
  return new SignJWT({ kind: claims.kind, tv: claims.tv, at: claims.at ?? Math.floor(Date.now() / 1000) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${ttlSec}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined, kind: SessionKind): Promise<TokenClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (payload.kind !== kind || typeof payload.sub !== "string" || typeof payload.tv !== "number") return null;
    return { sub: payload.sub, kind, tv: payload.tv, iat: payload.iat, at: typeof payload.at === "number" ? payload.at : payload.iat };
  } catch {
    return null;
  }
}

export function cookieOptions(maxAgeSec: number) {
  return { httpOnly: true, secure: isProd(), sameSite: "lax" as const, path: "/", maxAge: maxAgeSec };
}

/** Set a session cookie in a Route Handler / Server Action. */
export async function setSessionCookie(name: string, token: string, maxAgeSec: number): Promise<void> {
  const { cookies } = await import("next/headers");
  (await cookies()).set(name, token, cookieOptions(maxAgeSec));
}

export async function clearSessionCookie(name: string): Promise<void> {
  const { cookies } = await import("next/headers");
  (await cookies()).set(name, "", cookieOptions(0));
}

export type CookieSource = { cookies: { get(name: string): { value: string } | undefined } };

/** Read a cookie from an explicit request (preferred) or from next/headers (Server Components/Actions). Returns undefined outside a request. */
export async function readCookie(name: string, req?: CookieSource): Promise<string | undefined> {
  if (req) return req.cookies.get(name)?.value;
  try {
    const { cookies } = await import("next/headers");
    return (await cookies()).get(name)?.value;
  } catch {
    return undefined;
  }
}

/** Raw `Set-Cookie` value (for responses built outside next/headers). */
export function serializeSessionCookie(name: string, value: string, maxAgeSec: number): string {
  const o = cookieOptions(maxAgeSec);
  return `${name}=${value}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax${o.secure ? "; Secure" : ""}`;
}

/**
 * Sliding admin session: when the presented token is older than 10 minutes (and the absolute 12h limit is not reached),
 * returns a fresh `Set-Cookie` value with a new 2h expiry. Returns null otherwise.
 */
export async function refreshedAdminCookie(token: string | undefined): Promise<string | null> {
  const c = await verifySession(token, "admin");
  if (!c?.iat) return null;
  const now = Math.floor(Date.now() / 1000);
  const at = c.at ?? c.iat;
  if (now - c.iat < 600 || now - at >= ADMIN_ABSOLUTE_SEC) return null;
  const ttl = Math.min(ADMIN_TTL_SEC, ADMIN_ABSOLUTE_SEC - (now - at));
  return serializeSessionCookie(ADMIN_COOKIE, await signSession({ ...c, at }, ttl), ttl);
}
