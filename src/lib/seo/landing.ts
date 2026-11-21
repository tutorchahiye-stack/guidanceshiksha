// Programmatic SEO landing pages: shared loaders + the sitemap contract.
// The sitemap (getSeoLandingPaths) and the pages (generateStaticParams) are built from the same functions,
// so they always agree about which pages exist.
import { getAllColleges } from "@/server/content/directory";
import type { College } from "@/data/colleges";
import { COURSES, allCityGroups, cityPages, collegesForCourse, comboPages, courseHasPage, type CityGroup, type CourseDef } from "@/data/seo-landing";
import { GUIDES, guidesForSite } from "@/data/seo/guides";

export type SeoLandingPath = { path: string; lastModified?: Date; priority?: number; changeFrequency?: "daily" | "weekly" | "monthly" };
type SiteKey = "guidance" | "jee" | "cuet";

export type LandingData = {
  colleges: College[];
  /** Every city in the data (for lookups). */
  allCities: CityGroup[];
  /** Cities with enough colleges to be indexable. */
  cities: CityGroup[];
  /** Courses with at least one college. */
  courses: { def: CourseDef; colleges: College[] }[];
  /** Course x city pairs with enough colleges. */
  combos: { course: string; city: string; count: number }[];
};

export async function loadLanding(): Promise<LandingData> {
  const colleges = await getAllColleges();
  return {
    colleges,
    allCities: allCityGroups(colleges),
    cities: cityPages(colleges),
    courses: COURSES.filter((d) => courseHasPage(colleges, d)).map((def) => ({ def, colleges: collegesForCourse(colleges, def) })),
    combos: comboPages(colleges),
  };
}

/** Indexable programmatic landing pages (city / course / guide) for a site. Return [] when none. */
export async function getSeoLandingPaths(siteKey: SiteKey): Promise<SeoLandingPath[]> {
  const guides = guidesForSite(siteKey);
  const out: SeoLandingPath[] = [];
  if (guides.length) {
    out.push({ path: "/guides", priority: 0.7, changeFrequency: "monthly", lastModified: new Date(Math.max(...guides.map((g) => Date.parse(g.reviewed)))) });
    for (const g of guides) out.push({ path: `/guides/${g.slug}`, priority: 0.7, changeFrequency: "monthly", lastModified: new Date(g.reviewed) });
  }
  if (siteKey !== "guidance") return out;

  const d = await loadLanding();
  for (const c of d.cities) out.push({ path: `/colleges/city/${c.slug}`, priority: 0.8, changeFrequency: "weekly" });
  for (const c of d.courses) out.push({ path: `/colleges/course/${c.def.slug}`, priority: 0.8, changeFrequency: "weekly" });
  for (const c of d.combos) out.push({ path: `/colleges/course/${c.course}/${c.city}`, priority: 0.7, changeFrequency: "weekly" });
  return out;
}

export const ALL_GUIDE_SLUGS = GUIDES.map((g) => g.slug);
