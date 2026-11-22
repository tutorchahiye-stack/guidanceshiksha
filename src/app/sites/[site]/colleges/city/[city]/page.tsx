import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageShell from "@/components/pages/PageShell";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getRowsFor } from "@/server/content/catalog-queries";
import { ADMISSION_YEAR, MIN_CITY_COLLEGES, categoryPhrase, cityFaqs, cityIntro, coursesInCity, plural } from "@/data/seo-landing";
import { loadLanding } from "@/lib/seo/landing";
import CollegeFilterList from "@/components/pages/landing/CollegeFilterList";
import FaqBlock from "@/components/pages/landing/FaqBlock";
import LandingCta from "@/components/pages/landing/LandingCta";
import LinkGrid from "@/components/pages/landing/LinkGrid";
import PopularLinks from "@/components/pages/landing/PopularLinks";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; city: string }> };

export async function generateStaticParams() {
  // Programmatic landing pages exist on the Guidance site only: bottom-up params (site + segment) so no other site prerenders them.
  const d = await loadLanding();
  return d.cities.map((c) => ({ site: "guidance", city: c.slug }));
}

async function resolve(siteKey: string, slug: string) {
  const site = getSiteByKey(siteKey);
  if (site.key !== "guidance") return null;
  const d = await loadLanding();
  const g = d.allCities.find((c) => c.slug === slug);
  if (!g || g.colleges.length < MIN_CITY_COLLEGES) return null;
  return { site, d, g };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { site: siteKey, city } = await params;
  const r = await resolve(siteKey, city);
  if (!r) return { robots: { index: false, follow: true } };
  const { g } = r;
  const phrase = categoryPhrase(g.colleges);
  return pageMetadata(
    siteKey,
    `/colleges/city/${g.slug}`,
    `Top ${phrase} Colleges in ${g.name} ${ADMISSION_YEAR}: Courses & Fees`,
    `Compare ${plural(g.colleges.length, "college")} in ${g.name}: ${phrase} institutions with courses, approximate fees, eligibility, admission route and a free counselling form. Verify dates on official notices.`,
  );
}

export default async function CityPage({ params }: Params) {
  const { site: siteKey, city } = await params;
  const r = await resolve(siteKey, city);
  if (!r) notFound();
  const { site, d, g } = r;
  const path = `/colleges/city/${g.slug}`;
  const phrase = categoryPhrase(g.colleges);
  const items = await getRowsFor(g.colleges);
  const courses = coursesInCity(g.colleges);
  const comboSet = new Set(d.combos.filter((c) => c.city === g.slug).map((c) => c.course));
  const faqs = cityFaqs(g);
  const intro = cityIntro(g);
  const others = d.cities.filter((c) => c.slug !== g.slug);
  const title = `Top ${phrase} Colleges in ${g.name} ${ADMISSION_YEAR}: Courses, Fees & Admission`;

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Colleges", path: "/colleges" }, { name: `Colleges in ${g.name}`, path }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `Colleges in ${g.name}`,
          itemListElement: g.colleges.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/colleges/${c.slug}`), name: c.name })),
        }}
      />
      <PageShell
        title={title}
        subtitle={`${plural(g.colleges.length, "college")} in ${g.name}${g.state && g.state !== g.name ? `, ${g.state}` : ""}${courses.length ? ` · ${plural(courses.length, "course")} to compare` : ""}`}
        crumbs={crumbs({ label: "Colleges", href: "/colleges" }, { label: `Colleges in ${g.name}` })}
        actions={[{ label: "Get free counselling", href: "#enquire", variant: "yel" }]}
      >
        <div className="max-w-3xl space-y-3 text-[15.5px] leading-7 text-slate-700">
          {intro.map((t, i) => <p key={i}>{t}</p>)}
        </div>

        {courses.length > 0 && (
          <section className="mt-8" aria-labelledby="city-courses-h">
            <h2 id="city-courses-h" className="text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl">Popular courses in {g.name}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {courses.map(({ def, n }) => (
                <li key={def.slug}>
                  <Link href={comboSet.has(def.slug) ? `/colleges/course/${def.slug}/${g.slug}` : `/colleges/course/${def.slug}`} className="chip !min-h-9 !px-3 !py-1.5">
                    {def.short} <span className="font-normal opacity-80">({n})</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8" aria-labelledby="city-list-h">
          <h2 id="city-list-h" className="mb-4 text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl">Colleges in {g.name}</h2>
          <CollegeFilterList items={items} />
        </section>

        <section className="mt-10 max-w-3xl" aria-labelledby="city-admit-h">
          <h2 id="city-admit-h" className="text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl">How admission works for colleges in {g.name}</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15.5px] leading-7 text-slate-700">
            <li>B.Tech: usually JEE Main based counselling at IPU-affiliated colleges; private and deemed universities may also use their own test or Class 12 marks.</li>
            <li>BBA, BCA, law, BJMC and B.Ed: commonly the IPU CET or CUET, or the university&apos;s own process.</li>
            <li>MBA and MCA: scores such as CAT, MAT, CMAT, CUET (PG) or the university&apos;s own test.</li>
            <li>Always verify dates, fees and seat rules on the official notice. Read our <Link href="/guides/ipu-admission-process-2027" className="font-semibold text-[var(--red,#E0243A)] underline">IPU admission process guide</Link> and the <Link href="/guides/documents-required-for-ipu-admission" className="font-semibold text-[var(--red,#E0243A)] underline">documents checklist</Link>.</li>
          </ul>
        </section>

        <FaqBlock items={faqs} title={`FAQs: colleges in ${g.name}`} />
        <LandingCta
          title={`Need help choosing a college in ${g.name}?`}
          text="Tell us your course and budget. A counsellor will help you compare colleges and understand the admission route."
          courses={site.enquiryCourses}
          source={`City Page: ${g.slug}`}
        />

        <LinkGrid
          id="related-cities"
          title="Colleges in nearby cities"
          items={others.map((c) => ({ label: `Colleges in ${c.name}`, href: `/colleges/city/${c.slug}`, sub: plural(c.colleges.length, "college") }))}
        />
        <p className="note mt-8">Information is collected from official college websites and is for guidance only. Fees, seats, programmes and eligibility change every year; verify with the college and the official notice before applying. Listing does not imply endorsement.</p>
      </PageShell>
      <PopularLinks siteKey={site.key} />
    </>
  );
}
