import type { NavItem, SiteConfig } from "@/sites/types";
import { DEFAULT_CATALOG, buildNav, type NavCatalog } from "@/sites/shared";
import { applyScope, levelInScope, scopeSlug } from "@/lib/catalog-scope";
import { getAllColleges, getDepartments, getExams } from "@/server/content/directory";
import { getSiteConfig } from "@/server/content/settings";

export type FooterProgramme = { dept: string; slug: string; courses: { name: string; href: string }[] };
export type HeadOffice = { name: string; address: string; phones: string[]; emails: string[]; hours?: string; mapUrl: string };
export type ChromeData = {
  nav: NavItem[];
  programmes: FooterProgramme[];
  topColleges: { name: string; href: string }[];
  hq: HeadOffice;
};

/** Never let a slow / failing loader break the page chrome: fall back to the static value. */
async function safe<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    const v = await load();
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

const courseHref = (name: string) => `/colleges?course=${encodeURIComponent(name)}`;

/** Single head office (Guidance Shiksha) shown in every site's footer: max 2 phones and 2 emails, read from the guidance site settings. */
async function headOffice(site: SiteConfig): Promise<HeadOffice> {
  const hqSite = await safe(() => getSiteConfig("guidance"), site);
  const c = hqSite.contact;
  const office = c.offices.find((o) => /head/i.test(o.label)) ?? c.offices[0];
  const address = office?.address ?? "";
  return {
    name: hqSite.name,
    address,
    phones: c.phones.slice(0, 2),
    emails: c.emails.slice(0, 2),
    hours: c.hours,
    mapUrl: c.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hqSite.name} ${address}`.trim())}`,
  };
}

/**
 * Everything the public header / footer render beyond the static SiteConfig: catalogue menus, footer programme links,
 * top colleges and the head office. DB loaders (cached, tagged) with static fallbacks, narrowed by `site.catalogScope`.
 */
export async function getChromeData(site: SiteConfig): Promise<ChromeData> {
  const scope = site.catalogScope;
  const [colleges, depts, exams, hq] = await Promise.all([
    safe(getAllColleges, []),
    safe(getDepartments, []),
    safe(getExams, []),
    headOffice(site),
  ]);

  const scopedColleges = applyScope(colleges, scope);
  const scopedDepts = applyScope(depts, scope).map((d) => ({ ...d, courses: d.courses.filter((c) => levelInScope(c.level, scope)) }));

  const cityCount = new Map<string, number>();
  for (const c of scopedColleges) if (c.city) cityCount.set(c.city, (cityCount.get(c.city) ?? 0) + 1);
  const cities = [...cityCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, count]) => ({ name, slug: scopeSlug(name), count }));

  const catalog: NavCatalog = {
    departments: scopedDepts.length ? scopedDepts.map((d) => ({ title: d.dept, slug: scopeSlug(d.dept), courses: d.courses })) : DEFAULT_CATALOG.departments,
    cities: cities.length ? cities : DEFAULT_CATALOG.cities,
    topColleges: scopedColleges.slice(0, 8).map((c) => ({ name: c.shortName || c.name, slug: c.slug })),
    exams: exams.length ? exams.map((e) => ({ slug: e.slug, name: e.name, group: e.group, level: e.level })) : DEFAULT_CATALOG.exams,
  };

  return {
    nav: buildNav(site.key !== "guidance", scope, catalog, site.key === "guidance"),
    programmes: scopedDepts
      .filter((d) => d.courses.length > 0)
      .map((d) => ({ dept: d.dept, slug: scopeSlug(d.dept), courses: d.courses.map((c) => ({ name: c.name, href: courseHref(c.name) })) })),
    topColleges: scopedColleges.slice(0, 14).map((c) => ({ name: c.shortName || c.name, href: `/colleges/${c.slug}` })),
    hq,
  };
}
