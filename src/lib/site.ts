import { headers } from "next/headers";
import { guidance } from "@/sites/guidance";
import { jee } from "@/sites/jee";
import { cuet } from "@/sites/cuet";
import type { SiteConfig, SiteKey } from "@/sites/types";

export const SITES: Record<SiteKey, SiteConfig> = { guidance, jee, cuet };

/** Resolve the active site from the x-site header set by middleware (host based; ?site=jee|cuet|guidance in dev). */
export async function getSite(): Promise<SiteConfig> {
  const h = await headers();
  const key = (h.get("x-site") as SiteKey) || "guidance";
  return SITES[key] ?? guidance;
}
