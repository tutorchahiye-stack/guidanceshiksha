import { headers } from "next/headers";
import { guidance } from "@/sites/guidance";
import { jee } from "@/sites/jee";
import { cuet } from "@/sites/cuet";
import type { SiteConfig, SiteKey } from "@/sites/types";

export const SITES: Record<SiteKey, SiteConfig> = { guidance, jee, cuet };
export const SITE_KEYS = ["guidance", "jee", "cuet"] as const satisfies readonly SiteKey[];

export const isSiteKey = (v: unknown): v is SiteKey => typeof v === "string" && (SITE_KEYS as readonly string[]).includes(v);

/**
 * Static config for a site key (the `[site]` route param). Pure and synchronous: safe in static / ISR rendering.
 * Throws for an unknown key (the route tree uses `dynamicParams = false`, so that cannot happen for public pages).
 */
export function getSiteByKey(key: string): SiteConfig {
  if (!isSiteKey(key)) throw new Error(`Unknown site key: ${key}`);
  return SITES[key];
}

/**
 * Request-based resolution (x-site header set by middleware). ONLY for non-public contexts: route handlers that
 * must stay host-aware (robots, sitemap, llms.txt, manifest), API routes, admin, auth.
 * NEVER call this from a public page / layout: it reads headers() and would make the whole tree dynamic.
 */
export async function getSiteFromRequest(): Promise<SiteConfig> {
  const h = await headers();
  const key = h.get("x-site");
  return isSiteKey(key) ? SITES[key] : guidance;
}

/** Props of every page/layout/route under src/app/sites/[site]. */
export type SiteParams = { params: Promise<{ site: string }> };
