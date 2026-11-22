import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSiteByKey } from "@/lib/site";
import { getLiveSiteByKey } from "@/lib/content";
import { buildMetadata, type BuildMetadataInput } from "@/lib/seo/metadata";
import { siteOrigin } from "@/lib/seo/urls";
import { breadcrumbListLd } from "@/lib/seo/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import type { SiteConfig } from "@/sites/types";

export const NAVY = "var(--navy,#0B2559)";
export const ACCENT = "var(--accent,#E0243A)";

export function siteUrl(site: SiteConfig, path = "") {
  return `${siteOrigin(site)}${path}`;
}

/**
 * Standard per-page metadata. Delegates to the central buildMetadata(): per-site title template, clamped description,
 * clean canonical (query stripped), Open Graph + Twitter, robots (noindex off production / on private paths).
 */
export async function pageMetadata(siteKey: string, path: string, title: string, description?: string, opts: Partial<Omit<BuildMetadataInput, "site" | "path" | "title" | "description">> = {}): Promise<Metadata> {
  const site = await getLiveSiteByKey(siteKey);
  return buildMetadata({ site, path, title, description, ...opts });
}

export { JsonLd };

export function breadcrumbLd(site: SiteConfig, items: { name: string; path: string }[]) {
  return breadcrumbListLd(site, items);
}

export function crumbs(...items: { label: string; href?: string }[]) {
  return [{ label: "Home", href: "/" }, ...items];
}

/** For jee/cuet-only pages: returns the site, or triggers notFound() on the guidance site. */
export function requireScholarshipSite(siteKey: string): SiteConfig & { key: "jee" | "cuet" } {
  const site = getSiteByKey(siteKey);
  if (site.key === "guidance") notFound();
  return site as SiteConfig & { key: "jee" | "cuet" };
}

export { ui, waLink, telLink, fmtDate } from "./ui";
