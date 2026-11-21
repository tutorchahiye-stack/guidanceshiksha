/**
 * Pure JSON-LD builders (no React / next imports) so they can be unit-checked by scripts/check-jsonld.ts.
 * Rule: emit only data that really exists on the site. Missing values are omitted, never invented.
 */
import type { SiteConfig } from "@/sites/types";
import { absoluteUrl, siteOrigin } from "./urls";

export type LdNode = Record<string, unknown>;
const CTX = "https://schema.org";

/** Serialise for a <script type="application/ld+json"> tag (escapes `<` and line separators). */
export function serializeLd(data: unknown): string {
  const bs = String.fromCharCode(92);
  return JSON.stringify(data).split("<").join(bs + "u003c").split(String.fromCharCode(0x2028)).join(bs + "u2028").split(String.fromCharCode(0x2029)).join(bs + "u2029");
}

export const orgId = (site: SiteConfig) => `${siteOrigin(site)}/#organization`;
export const websiteId = (site: SiteConfig) => `${siteOrigin(site)}/#website`;
export const logoUrl = (site: SiteConfig) => absoluteUrl(site, "/icons/512");

function parseAddress(raw: string): LdNode {
  const pin = /\b(\d{6})\b/.exec(raw)?.[1];
  return {
    "@type": "PostalAddress",
    streetAddress: raw,
    ...(/new delhi/i.test(raw) ? { addressLocality: "New Delhi" } : {}),
    ...(/delhi/i.test(raw) ? { addressRegion: "Delhi" } : {}),
    ...(pin ? { postalCode: pin } : {}),
    addressCountry: "IN",
  };
}

const digitsPhone = (p: string) => p.replace(/[^\d+]/g, "");

/** Organization + EducationalOrganization for the site (home page). */
export function organizationLd(site: SiteConfig): LdNode {
  const phones = site.contact.phones.filter(Boolean);
  const email = site.contact.emails[0];
  const sameAs = site.contact.social.map((s) => s.url).filter((u) => /^https?:\/\//.test(u));
  return {
    "@context": CTX,
    "@type": ["Organization", "EducationalOrganization"],
    "@id": orgId(site),
    name: site.name,
    legalName: site.legalEntity,
    url: absoluteUrl(site, "/"),
    logo: { "@type": "ImageObject", url: logoUrl(site), width: 512, height: 512 },
    image: absoluteUrl(site, "/opengraph-image"),
    description: site.seo.description,
    ...(phones[0] ? { telephone: digitsPhone(phones[0]) } : {}),
    ...(email ? { email } : {}),
    address: site.contact.offices.map((o) => parseAddress(o.address)),
    areaServed: { "@type": "Country", name: "India" },
    contactPoint: phones.slice(0, 2).map((p, i) => ({
      "@type": "ContactPoint",
      telephone: digitsPhone(p),
      ...(email ? { email } : {}),
      contactType: i === 0 ? "admissions" : "customer support",
      areaServed: "IN",
      availableLanguage: ["English", "Hindi"],
    })),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

/** WebSite with a sitelinks SearchAction that targets the colleges directory search. */
export function websiteLd(site: SiteConfig): LdNode {
  return {
    "@context": CTX,
    "@type": "WebSite",
    "@id": websiteId(site),
    url: absoluteUrl(site, "/"),
    name: site.name,
    description: site.seo.description,
    inLanguage: "en-IN",
    publisher: { "@id": orgId(site) },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${siteOrigin(site)}/colleges?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbListLd(site: SiteConfig, items: { name: string; path: string }[]): LdNode {
  return {
    "@context": CTX,
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...items].map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(site, it.path) })),
  };
}

export function faqLd(faqs: { q: string; a: string }[]): LdNode | null {
  const list = faqs.filter((f) => f.q && f.a);
  if (!list.length) return null;
  return {
    "@context": CTX,
    "@type": "FAQPage",
    mainEntity: list.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export type ArticleInput = { path: string; title: string; description?: string; datePublished: string; dateModified?: string; image?: string; news?: boolean; section?: string };
export function articleLd(site: SiteConfig, a: ArticleInput): LdNode {
  const url = absoluteUrl(site, a.path);
  return {
    "@context": CTX,
    "@type": a.news ? "NewsArticle" : "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: a.title.slice(0, 110),
    ...(a.description ? { description: a.description } : {}),
    datePublished: a.datePublished,
    dateModified: a.dateModified || a.datePublished,
    image: [absoluteUrl(site, a.image || `${a.path}/opengraph-image`)],
    ...(a.section ? { articleSection: a.section } : {}),
    inLanguage: "en-IN",
    author: { "@type": "Organization", name: site.name, url: absoluteUrl(site, "/") },
    publisher: { "@type": "Organization", "@id": orgId(site), name: site.name, logo: { "@type": "ImageObject", url: logoUrl(site) } },
  };
}

export type CollegeInput = {
  slug: string; name: string; shortName?: string; city?: string; state?: string; address?: string; website?: string; about?: string;
  established?: string; phone?: string; email?: string;
};
export function collegeLd(site: SiteConfig, c: CollegeInput): LdNode {
  const addr: LdNode | undefined = c.address || c.city
    ? { "@type": "PostalAddress", streetAddress: c.address || undefined, addressLocality: c.city || undefined, addressRegion: c.state || undefined, addressCountry: "IN" }
    : undefined;
  return {
    "@context": CTX,
    "@type": ["CollegeOrUniversity", "EducationalOrganization"],
    name: c.name,
    ...(c.shortName && c.shortName !== c.name ? { alternateName: c.shortName } : {}),
    url: c.website || absoluteUrl(site, `/colleges/${c.slug}`),
    mainEntityOfPage: absoluteUrl(site, `/colleges/${c.slug}`),
    ...(c.about ? { description: c.about } : {}),
    ...(c.established && /^\d{4}$/.test(c.established) ? { foundingDate: c.established } : {}),
    ...(addr ? { address: addr } : {}),
    ...(c.phone ? { telephone: c.phone } : {}),
    ...(c.email ? { email: c.email } : {}),
    ...(c.website ? { sameAs: [c.website] } : {}),
  };
}

export function itemListLd(site: SiteConfig, name: string, items: { name: string; path: string }[], itemType?: string): LdNode | null {
  if (!items.length) return null;
  return {
    "@context": CTX,
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      ...(itemType ? { item: { "@type": itemType, name: it.name, url: absoluteUrl(site, it.path) } } : { name: it.name, url: absoluteUrl(site, it.path) }),
    })),
  };
}

export function courseLd(site: SiteConfig, c: { name: string; description: string; path?: string; provider?: string }): LdNode {
  return {
    "@context": CTX,
    "@type": "Course",
    name: c.name,
    description: c.description,
    ...(c.path ? { url: absoluteUrl(site, c.path) } : {}),
    provider: { "@type": "Organization", name: c.provider || site.name, url: absoluteUrl(site, "/") },
  };
}

/**
 * Event for a scholarship test. Returns null unless a real ISO start date is supplied (Google rejects dateless events,
 * and the site must not publish invented dates). Today every test date is "To be announced", so this stays unused.
 */
export function testEventLd(site: SiteConfig, e: { name: string; description: string; path: string; startDate?: string; endDate?: string }): LdNode | null {
  if (!e.startDate || Number.isNaN(Date.parse(e.startDate))) return null;
  return {
    "@context": CTX,
    "@type": "Event",
    name: e.name,
    description: e.description,
    startDate: e.startDate,
    ...(e.endDate && !Number.isNaN(Date.parse(e.endDate)) ? { endDate: e.endDate } : {}),
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: { "@type": "VirtualLocation", url: absoluteUrl(site, e.path) },
    organizer: { "@type": "Organization", name: site.name, url: absoluteUrl(site, "/") },
    url: absoluteUrl(site, e.path),
  };
}
