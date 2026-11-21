/**
 * Signed session cookies (JWT HS256 via jose). Stateless; revocation via users.token_version.
 * Cookies: `admin_session`, `student_session`: httpOnly, SameSite=Lax, Secure in production, path=/.
 */
import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret, isProd } from "../env";

export const ADMIN_COOKIE = "admin_session";
export const STUDENT_COOKIE = "student_session";
export const ADMIN_TTL_SEC = 60 * 60 * 12; // 12h
export const STUDENT_TTL_SEC = 60 * 60 * 24 * 7; // 7d

export type SessionKind = "admin" | "student";
export type TokenClaims = { sub: string; kind: SessionKind; tv: number };

const key = () => new TextEncoder().encode(getAuthSecret());

export async function signSession(claims: TokenClaims, ttlSec: number): Promise<string> {
  return new SignJWT({ kind: claims.kind, tv: claims.tv })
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
    return { sub: payload.sub, kind, tv: payload.tv };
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
