import type { SiteConfig } from "@/sites/types";
import {
  articleLd, breadcrumbListLd, collegeLd, courseLd, faqLd, itemListLd, organizationLd, testEventLd, websiteLd,
  type ArticleInput, type CollegeInput,
} from "@/lib/seo/jsonld";
import { JsonLd } from "./JsonLd";

/** Home page: Organization/EducationalOrganization + WebSite (sitelinks search box). */
export function SiteJsonLd({ site }: { site: SiteConfig }) {
  return <JsonLd data={[organizationLd(site), websiteLd(site)]} />;
}

/** BreadcrumbList for inner pages. `items` exclude Home (added automatically). */
export function BreadcrumbJsonLd({ site, items }: { site: SiteConfig; items: { name: string; path: string }[] }) {
  return <JsonLd data={breadcrumbListLd(site, items)} />;
}

export function FaqJsonLd({ faqs }: { faqs: { q: string; a: string }[] }) {
  return <JsonLd data={faqLd(faqs)} />;
}

export function ArticleJsonLd({ site, article }: { site: SiteConfig; article: ArticleInput }) {
  return <JsonLd data={articleLd(site, article)} />;
}

export function CollegeJsonLd({ site, college }: { site: SiteConfig; college: CollegeInput }) {
  return <JsonLd data={collegeLd(site, college)} />;
}

export function ItemListJsonLd({ site, name, items, itemType }: { site: SiteConfig; name: string; items: { name: string; path: string }[]; itemType?: string }) {
  return <JsonLd data={itemListLd(site, name, items, itemType)} />;
}

export function CourseJsonLd({ site, course }: { site: SiteConfig; course: { name: string; description: string; path?: string; provider?: string } }) {
  return <JsonLd data={courseLd(site, course)} />;
}

/** Renders nothing unless a real start date is supplied. */
export function TestEventJsonLd({ site, event }: { site: SiteConfig; event: { name: string; description: string; path: string; startDate?: string; endDate?: string } }) {
  return <JsonLd data={testEventLd(site, event)} />;
}
