import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { compileRedirects, matchRedirect, type CompiledRedirects, type RedirectRule } from "@/lib/seo/redirects";
import { LEGACY_HOSTS, NOINDEX_VALUE, PROD_HOSTS, STAGING_HOSTS, isIndexableHost, isPrivatePath, normalizeHost, stripWww } from "@/lib/seo/hosts";

/** Production hosts (www stripped before lookup). Query/cookie site override is ignored on these. */
const HOSTS: Record<string, string> = { ...PROD_HOSTS, ...LEGACY_HOSTS, ...STAGING_HOSTS };
const KEYS = new Set(["guidance", "jee", "cuet"]);
/** Paths whose case is significant (file keys, API tokens) and must not be lower-cased. */
const CASE_SENSITIVE = /^\/(api|_next|admin)(\/|$)/;
/** Trees that are never rewritten: admin + API (dynamic, cookie auth), Next internals. */
const NO_REWRITE = /^\/(admin|api|_next)(\/|$)/;
/**
 * Host-aware route handlers that must stay at the app root (they read the Host header; the CDN caches them per host):
 * robots.txt, sitemap.xml, sitemap-chunks/*, llms.txt, manifest.webmanifest.
 */
const ROOT_HANDLERS = /^\/(robots\.txt|sitemap\.xml|sitemap-chunks(\/|$)|llms\.txt|manifest\.webmanifest)/;
/** Files with an extension are static assets (public/) or root handlers: never rewritten. Exceptions: per-site generated icons. */
const HAS_EXT = /\.[a-z0-9]{1,8}$/i;
const REWRITE_EXT_EXCEPTIONS = /^\/(favicon\.ico|icons\/[^/]+)$/;
/** /sites/* is an internal implementation detail: direct access would create duplicate URLs, so it is a hard 404. */
const INTERNAL = /^\/sites(\/|$)/;

/**
 * Admin-managed redirects (Admin > SEO > Redirects). The edge cannot reach the database, so the rules come from /api/redirects
 * (cached by the CDN for a minute) and are kept in memory per isolate: first request waits (max 1.5s), later ones never wait
 * (stale rules are served while a refresh runs in the background).
 */
const RULES = new Map<string, { at: number; c: CompiledRedirects; busy: boolean }>();
const RULES_TTL = 60_000;
async function fetchRules(origin: string, key: string): Promise<CompiledRedirects | null> {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 1500);
    const r = await fetch(`${origin}/api/redirects?s=${key}`, { signal: ctl.signal, headers: { "x-redirect-fetch": "1" } });
    clearTimeout(t);
    if (!r.ok) return null;
    return compileRedirects(((await r.json()) as { rules?: RedirectRule[] }).rules ?? []);
  } catch { return null; }
}
async function redirectsFor(origin: string, key: string, event: NextFetchEvent): Promise<CompiledRedirects | null> {
  const cur = RULES.get(key);
  const now = Date.now();
  if (!cur) {
    const c = await fetchRules(origin, key);
    RULES.set(key, { at: now - (c ? 0 : RULES_TTL - 10_000), c: c ?? compileRedirects([]), busy: false }); // failed: retry in 10s
    return c;
  }
  if (now - cur.at > RULES_TTL && !cur.busy) {
    cur.busy = true;
    event.waitUntil(fetchRules(origin, key).then((c) => { RULES.set(key, { at: Date.now() - (c ? 0 : RULES_TTL - 10_000), c: c ?? cur.c, busy: false }); }));
  }
  return cur.c;
}

export async function middleware(req: NextRequest, event: NextFetchEvent) {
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

  // Internal rewrite target: not reachable from outside (renders the global not-found, status 404).
  if (INTERNAL.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/not-found-404";
    const res = NextResponse.rewrite(url, { status: 404 });
    res.headers.set("X-Robots-Tag", "noindex");
    return res;
  }

  const q = req.nextUrl.searchParams.get("site");
  const cookie = req.cookies.get("site")?.value;
  // ?site= / cookie override only for non-production hosts (localhost, *.vercel.app, ...)
  const pick = [q, cookie].find((v) => v && KEYS.has(v));
  const key = prod ?? pick ?? process.env.DEFAULT_SITE ?? "guidance";
  const headers = new Headers(req.headers);
  headers.set("x-site", key);

  const rewrite =
    !NO_REWRITE.test(pathname) && !ROOT_HANDLERS.test(pathname) && (!HAS_EXT.test(pathname) || REWRITE_EXT_EXCEPTIONS.test(pathname));
  if (rewrite) {
    const rules = await redirectsFor(req.nextUrl.origin, key, event);
    const hit = rules ? matchRedirect(rules, pathname) : null;
    if (hit) {
      const abs = /^https?:\/\//i.test(hit.to);
      const dest = abs ? new URL(hit.to) : req.nextUrl.clone();
      if (!abs) {
        const [p, q] = hit.to.split("?");
        dest.pathname = p;
        if (q !== undefined) dest.search = `?${q}`;
      }
      if (!(dest.origin === req.nextUrl.origin && dest.pathname === pathname)) return NextResponse.redirect(dest, hit.code as 301 | 302);
    }
  }
  let res: NextResponse;
  if (rewrite) {
    // Standard multi-tenant rewrite: host -> /sites/<key><path>. The browser URL never changes; each page is static/ISR per site.
    const url = req.nextUrl.clone();
    url.pathname = `/sites/${key}${pathname === "/" ? "" : pathname}`;
    res = NextResponse.rewrite(url, { request: { headers } });
  } else {
    res = NextResponse.next({ request: { headers } });
  }
  if (!prod && q && KEYS.has(q)) res.cookies.set("site", q, { path: "/" });

  // Indexing control via header (works for HTML, images, PDFs alike). Pages are static and host-agnostic, so this is where
  // "production domains only" is enforced for HTML.
  const searching = req.nextUrl.searchParams.has("q");
  if (!isIndexableHost(rawHost) || q || isPrivatePath(pathname)) res.headers.set("X-Robots-Tag", NOINDEX_VALUE);
  else if (searching) res.headers.set("X-Robots-Tag", "noindex, follow"); // internal search results are not landing pages
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|brand/|banners/|institutes/|promo/|departments/|about/).*)"] };
