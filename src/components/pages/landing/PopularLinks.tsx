import Link from "next/link";
import { getSiteByKey } from "@/lib/site";
import { loadLanding } from "@/lib/seo/landing";
import { ADMISSION_YEAR } from "@/data/seo-landing";
import { guidesForSite } from "@/data/seo/guides";

/**
 * "Popular searches" internal-link block: city pages, course pages and guides.
 * Server component; renders nothing when there is nothing to link to. Safe to mount in the footer or home page.
 */
export default async function PopularLinks({ siteKey, className = "", heading = "Popular searches", showGuides = true }: { siteKey: string; className?: string; heading?: string; showGuides?: boolean }) {
  const site = getSiteByKey(siteKey);
  const guides = showGuides ? guidesForSite(site.key).slice(0, 6) : [];
  let cities: { slug: string; name: string; n: number }[] = [];
  let courses: { slug: string; short: string }[] = [];
  if (site.key === "guidance") {
    try {
      const d = await loadLanding();
      cities = d.cities.map((c) => ({ slug: c.slug, name: c.name, n: c.colleges.length }));
      courses = d.courses.map((c) => ({ slug: c.def.slug, short: c.def.short }));
    } catch {
      /* data unavailable: render guides only */
    }
  }
  if (!cities.length && !courses.length && !guides.length) return null;

  const col = "min-w-0";
  const h3 = "mb-2 text-[15px] font-bold text-[var(--navy,#0B2559)]";
  const a = "inline-flex min-h-8 items-center rounded-full border border-[var(--line,#dfe6f3)] bg-white px-3 py-1 text-[13.5px] font-medium text-[var(--navy,#0B2559)] transition hover:border-[var(--navy,#0B2559)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy,#0B2559)]";
  return (
    <section className={`mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 ${className}`} aria-labelledby="popular-searches-h">
      <h2 id="popular-searches-h" className="mb-4 text-xl font-bold text-[var(--navy,#0B2559)]">{heading}</h2>
      <div className="grid gap-6 md:grid-cols-3">
        {cities.length > 0 && (
          <div className={col}>
            <h3 className={h3}>Colleges by city</h3>
            <ul className="flex flex-wrap gap-2">
              {cities.map((c) => <li key={c.slug}><Link href={`/colleges/city/${c.slug}`} className={a}>Colleges in {c.name}</Link></li>)}
            </ul>
          </div>
        )}
        {courses.length > 0 && (
          <div className={col}>
            <h3 className={h3}>Colleges by course</h3>
            <ul className="flex flex-wrap gap-2">
              {courses.map((c) => <li key={c.slug}><Link href={`/colleges/course/${c.slug}`} className={a}>{c.short} colleges</Link></li>)}
            </ul>
          </div>
        )}
        {guides.length > 0 && (
          <div className={col}>
            <h3 className={h3}>Admission guides {ADMISSION_YEAR}</h3>
            <ul className="flex flex-wrap gap-2">
              {guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`} className={a}>{g.short}</Link></li>)}
              <li><Link href="/guides" className={`${a} !font-semibold`}>All guides</Link></li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
