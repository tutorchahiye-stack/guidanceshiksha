import { guidance } from "@/sites/guidance";
import { jee } from "@/sites/jee";
import { cuet } from "@/sites/cuet";
import type { SiteConfig, SiteKey } from "@/sites/types";

/** Static per-site config (seed + fallback). Same data as src/lib/site.ts SITES without the next/headers import. */
export const SITES_STATIC: Record<SiteKey, SiteConfig> = { guidance, jee, cuet };
