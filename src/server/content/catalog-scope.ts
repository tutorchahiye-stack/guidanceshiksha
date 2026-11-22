/** What each site shows from the shared catalog (departments / levels / course categories). Seed source + build/degraded fallback. */
import { COURSE_CATEGORIES } from "@/data/courses";
import { deptSlug } from "@/data/colleges";
import type { SiteKey } from "../db/enums";
import type { CatalogScope } from "../db/schema";

const onSite = (k: string) => COURSE_CATEGORIES.filter((c) => (c.sites as string[]).includes(k)).map((c) => c.slug);

export function defaultCatalogScope(key: SiteKey): CatalogScope {
  if (key === "jee") return { departments: [deptSlug("Engineering & Technology")], levels: ["UG", "PG"], courseCategories: onSite("jee"), collegeCategories: [] };
  if (key === "cuet") {
    return {
      departments: ["Management", "Law", "Computer Applications & IT", "Journalism & Media", "Commerce & Arts", "Hospitality & Tourism", "Other"].map(deptSlug),
      levels: ["UG"], courseCategories: onSite("cuet"), collegeCategories: [],
    };
  }
  return { departments: [], levels: [], courseCategories: [], collegeCategories: [] }; // guidance: everything
}
