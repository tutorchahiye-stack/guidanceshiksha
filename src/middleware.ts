import { NextResponse, type NextRequest } from "next/server";
import { LEGACY_HOSTS, NOINDEX_VALUE, PROD_HOSTS, isIndexableHost, isPrivatePath, normalizeHost, stripWww } from "@/lib/seo/hosts";

/** Production hosts (www stripped before lookup). Query/cookie site override is ignored on these. */
const HOSTS: Record<string, string> = { ...PROD_HOSTS, ...LEGACY_HOSTS };
const KEYS = new Set(["guidance", "jee", "cuet"]);
/** Paths whose case is significant (file keys, API tokens) and must not be lower-cased. */
const CASE_SENSITIVE = /^\/(api|_next|admin)(\/|$)/;

export function middleware(req: NextRequest) {
  const rawHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const host = stripWww(normalizeHost(rawHost));
  const prod = HOSTS[host];
  const { pathname } = req.nextUrl;

  // Lowercase paths (one URL per page). 308 keeps the method; query is preserved. www -> apex is handled in next.config redirects.
  if (host in PROD_HOSTS && !CASE_SENSITIVE.test(pathname) && pathname !== pathname.toLowerCase()) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.toLowerCase();
    return NextResponse.redirect(url, 308);
  }

  const q = req.nextUrl.searchParams.get("site");
  const cookie = req.cookies.get("site")?.value;
  // ?site= / cookie override only for non-production hosts (localhost, *.vercel.app, ...)
  const pick = [q, cookie].find((v) => v && KEYS.has(v));
  const key = prod ?? pick ?? process.env.DEFAULT_SITE ?? "guidance";
  const headers = new Headers(req.headers);
  headers.set("x-site", key);
  const res = NextResponse.next({ request: { headers } });
  if (!prod && q && KEYS.has(q)) res.cookies.set("site", q, { path: "/" });

  // Indexing control via header (works for HTML, images, PDFs alike).
  const searching = req.nextUrl.searchParams.has("q");
  if (!isIndexableHost(rawHost) || q || isPrivatePath(pathname)) res.headers.set("X-Robots-Tag", NOINDEX_VALUE);
  else if (searching) res.headers.set("X-Robots-Tag", "noindex, follow"); // internal search results are not landing pages
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|brand/|banners/|institutes/|promo/|departments/|about/).*)"] };
