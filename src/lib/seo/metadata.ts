import type { Metadata, Viewport } from "next";
import type { SiteConfig } from "@/sites/types";
import { envAllowsIndexing, isPrivatePath } from "./hosts";
import { absoluteUrl, canonicalPath, clampDescription, siteOrigin } from "./urls";
import { getSeoConfig, pageSeoFor, resolvedOg } from "@/server/content/seo-config";

export { absoluteUrl, canonicalPath, clampDescription, siteOrigin };

export const OG_SIZE = { width: 1200, height: 630 } as const;

const DETAIL = /^\/(colleges|news|exams)\/([^/]+)$/;
/** Default social image for a path: per-page dynamic OG for college/news/exam detail pages, else the site-level image. */
export function defaultImagePath(site: SiteConfig, path: string): string {
  const m = DETAIL.exec(path);
  if (m && m[2] !== "city") return `${path}/opengraph-image`;
  return site.seo.ogImage || "/opengraph-image";
}

/**
 * Whether this DEPLOYMENT may be indexed (VERCEL_ENV=production). Pages are static and shared by every host, so the host check
 * (production domains only) is enforced by middleware (X-Robots-Tag), robots.txt and next.config headers instead of in the HTML.
 */
export async function requestIsIndexable(): Promise<boolean> {
  return envAllowsIndexing();
}

export type BuildMetadataInput = {
  site: SiteConfig;
  /** Path on the site, e.g. "/colleges/abc". Query strings are stripped: the canonical is always the clean path. */
  path: string;
  title?: string;
  description?: string;
  image?: string | { url: string; width?: number; height?: number; alt?: string };
  type?: "website" | "article";
  noindex?: boolean;
  keywords?: string[];
  publishedTime?: string;
  modifiedTime?: string;
  /** Skip the " | Site name" template (title already contains the brand). */
  absoluteTitle?: boolean;
  /** Explicit canonical URL/path (admin SEO override). Defaults to the clean page path. */
  canonical?: string;
};

/** Pure builder; `indexable` comes from {@link requestIsIndexable}. */
export function composeMetadata(input: BuildMetadataInput, indexable: boolean): Metadata {
  const { site } = input;
  const path = canonicalPath(input.path);
  const isHome = path === "/";
  const url = absoluteUrl(site, input.canonical || path);
  const description = clampDescription(input.description || site.seo.description || site.tagline || site.name);
  const rawTitle = input.title?.trim();
  const bare = !rawTitle;
  const brandInTitle = !!rawTitle && rawTitle.toLowerCase().includes(site.name.toLowerCase());
  const absolute = input.absoluteTitle || brandInTitle || (isHome && bare);
  const plain = rawTitle || site.seo.title;
  const title: Metadata["title"] = absolute ? { absolute: plain } : plain;
  const socialTitle = absolute ? plain : `${plain} | ${site.name}`;

  const img = typeof input.image === "object" ? input.image : { url: input.image || defaultImagePath(site, path) };
  const image = { url: absoluteUrl(site, img.url), width: img.width ?? OG_SIZE.width, height: img.height ?? OG_SIZE.height, alt: img.alt ?? socialTitle };

  // The colleges/exams directories live on all three domains; only the Guidance site should rank for them
  // (avoids duplicate-content between domains). Users still see them on jee/cuet.
  const sharedDirectory = site.key !== "guidance" && /^\/(colleges|exams|courses)(\/|$)/.test(path);
  const noindex = input.noindex || !indexable || isPrivatePath(path) || sharedDirectory;
  return {
    title,
    description,
    ...(input.keywords?.length ? { keywords: input.keywords } : {}),
    alternates: { canonical: url, languages: { "en-IN": url } },
    authors: [{ name: site.name, url: siteOrigin(site) }],
    creator: site.legalEntity,
    publisher: site.name,
    openGraph: {
      type: input.type ?? "website",
      siteName: site.name,
      locale: "en_IN",
      url,
      title: socialTitle,
      description,
      images: [image],
      ...(input.type === "article" ? { publishedTime: input.publishedTime, modifiedTime: input.modifiedTime, authors: [site.name] } : {}),
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, images: [image.url] },
    robots: noindex
      ? { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  };
}

/** Central per-page metadata. All pages (via pageMetadata) and the landing pages should go through this. */
export async function buildMetadata(input: BuildMetadataInput): Promise<Metadata> {
  const indexable = await requestIsIndexable();
  // Admin SEO centre: per-URL overrides + site defaults (cached per site, tag site:<key>:settings, so edits go live on save).
  const cfg = await getSeoConfig(input.site.key);
  const o = pageSeoFor(cfg, input.path);
  const merged: BuildMetadataInput = { ...input };
  if (o?.title) merged.title = o.title;
  if (o?.description) merged.description = o.description;
  if (o?.canonical) merged.canonical = o.canonical;
  if (o?.ogImage) merged.image = resolvedOg(o.ogImage) ?? input.image;
  else if (!input.image && cfg.defaults.ogImage && !DETAIL.test(canonicalPath(input.path))) merged.image = resolvedOg(cfg.defaults.ogImage);
  if (o?.keywords?.length) merged.keywords = o.keywords;
  if (o?.noindex) merged.noindex = true;
  const tpl = cfg.defaults.titleTemplate.trim();
  if (tpl && tpl.includes("%s") && merged.title && !merged.absoluteTitle && !merged.title.toLowerCase().includes(input.site.name.toLowerCase())) {
    // site-wide title template (e.g. "%s - {site}"); skipped when the title already carries the brand
    merged.title = tpl.replace("%s", merged.title).replace(/\{site\}/gi, input.site.name);
    merged.absoluteTitle = true;
  }
  return composeMetadata(merged, indexable);
}

/** Search engine ownership tags. Per-site env wins (GOOGLE_SITE_VERIFICATION_JEE), then the shared one. */
export function verificationFor(site: SiteConfig): NonNullable<Metadata["verification"]> {
  const k = site.key.toUpperCase();
  const pick = (n: string) => process.env[`${n}_${k}`]?.trim() || process.env[n]?.trim() || undefined;
  const other: Record<string, string> = {};
  const bing = pick("BING_SITE_VERIFICATION");
  if (bing) other["msvalidate.01"] = bing;
  const fb = pick("FACEBOOK_DOMAIN_VERIFICATION");
  if (fb) other["facebook-domain-verification"] = fb;
  return { google: pick("GOOGLE_SITE_VERIFICATION"), yandex: pick("YANDEX_SITE_VERIFICATION"), other };
}

export function viewportFor(site: SiteConfig): Viewport {
  return { themeColor: site.theme.navy, width: "device-width", initialScale: 1, colorScheme: "light" };
}
