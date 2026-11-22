"use client";
import { usePathname } from "next/navigation";

/** Internal rewrite prefix: the middleware serves every public URL from /sites/<key>/<path>. */
const PREFIX = /^\/sites\/(?:guidance|jee|cuet)(?=\/|$)/;

/** Strip the internal `/sites/<key>` prefix so the path matches the URL in the address bar. Pure helper. */
export const stripSitePrefix = (path: string): string => path.replace(PREFIX, "") || "/";

/**
 * Drop-in replacement for usePathname() in public components. During static prerender (and on some client transitions)
 * Next reports the rewritten path (/sites/jee/colleges); this returns the public one (/colleges) so active-nav highlighting,
 * lead-source tagging and breadcrumbs behave the same everywhere.
 */
export function useSitePath(): string {
  return stripSitePrefix(usePathname() ?? "/");
}
