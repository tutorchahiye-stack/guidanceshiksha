import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageShell from "@/components/pages/PageShell";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getRowsFor } from "@/server/content/catalog-queries";
import { ADMISSION_YEAR, COURSES, DOCUMENTS, allCityGroups, categoryCounts, courseFaqs, joinList, plural } from "@/data/seo-landing";
import { getCourseDef } from "@/data/seo/courses";
import { loadLanding } from "@/lib/seo/landing";
import CollegeFilterList from "@/components/pages/landing/CollegeFilterList";
import FaqBlock from "@/components/pages/landing/FaqBlock";
import LandingCta from "@/components/pages/landing/LandingCta";
import LinkGrid from "@/components/pages/landing/LinkGrid";
import PopularLinks from "@/components/pages/landing/PopularLinks";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; course: string }> };

export async function generateStaticParams() {
  // Programmatic landing pages exist on the Guidance site only: bottom-up params (site + segment) so no other site prerenders them.
  const d = await loadLanding();
  return d.courses.map((c) => ({ site: "guidance", course: c.def.slug }));
}

async function resolve(siteKey: string, slug: string) {
  const site = getSiteByKey(siteKey);
  const def = getCourseDef(slug);
  if (site.key !== "guidance" || !def) return null;
  const d = await loadLanding();
  const hit = d.courses.find((c) => c.def.slug === slug);
  if (!hit) return null;
  return { site, d, def, colleges: hit.colleges };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { site: siteKey, course } = await params;
  const r = await resolve(siteKey, course);
  if (!r) return { robots: { index: false, follow: true } };
  const { def, colleges } = r;
  return pageMetadata(
    siteKey,
    `/colleges/course/${def.slug}`,
    `${def.short} Colleges in Delhi-NCR ${ADMISSION_YEAR}: Eligibility & Admission`,
    `${def.short} in Delhi-NCR: ${def.duration}, eligibility, admission route and ${plural(colleges.length, "college")} from our directory with city filter. ${def.summary}`.slice(0, 300),
  );
}

export default async function CoursePage({ params }: Params) {
  const { site: siteKey, course } = await params;
  const r = await resolve(siteKey, course);
  if (!r) notFound();
  const { site, d, def, colleges } = r;
  const path = `/colleges/course/${def.slug}`;
  const cities = allCityGroups(colleges);
  const k = categoryCounts(colleges);
  const comboCities = d.combos.filter((c) => c.course === def.slug);
  const parent = def.parent ? getCourseDef(def.parent) : undefined;
  const available = new Set(d.courses.map((c) => c.def.slug));
  const related = COURSES.filter((c) => c.slug !== def.slug && available.has(c.slug) && (c.family === def.family || c.parent === def.slug || c.slug === def.parent));
  const faqs = courseFaqs(def, colleges);
  const items = await getRowsFor(colleges);
  const examLinks = def.exams.map((s) => ({ slug: s, label: s === "jee-main" ? "JEE Main" : s === "cuet-ug" ? "CUET (UG)" : s === "cuet-pg" ? "CUET (PG)" : s === "ipu-cet" ? "IPU CET" : s === "mat-cmat" ? "MAT / CMAT" : s === "lsat-india" ? "LSAT-India" : s.toUpperCase() }));
  const h2 = "text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl";
  const ul = "mt-3 list-disc space-y-1.5 pl-5 text-[15.5px] leading-7 text-slate-700";

  const crumbList = parent
    ? crumbs({ label: "Courses", href: "/courses" }, { label: parent.short, href: `/colleges/course/${parent.slug}` }, { label: def.short })
    : crumbs({ label: "Courses", href: "/courses" }, { label: def.short });
  const ldCrumbs = [{ name: "Courses", path: "/courses" }, ...(parent ? [{ name: parent.short, path: `/colleges/course/${parent.slug}` }] : []), { name: def.short, path }];

  return (
    <>
      <JsonLd data={breadcrumbLd(site, ldCrumbs)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `${def.short} colleges in Delhi-NCR`,
          itemListElement: colleges.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/colleges/${c.slug}`), name: c.name })),
        }}
      />
      <PageShell
        title={`${def.short} Colleges in Delhi-NCR ${ADMISSION_YEAR}: Eligibility, Fees & Admission`}
        subtitle={`${def.name} · ${def.duration} · ${plural(colleges.length, "college")} in our directory`}
        crumbs={crumbList}
        actions={[{ label: "Get free counselling", href: "#enquire", variant: "yel" }]}
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 max-w-3xl space-y-3 text-[15.5px] leading-7 text-slate-700">
            {def.about.map((t, i) => <p key={i}>{t}</p>)}
            <p>
              In our directory, {plural(colleges.length, "college")} offer {def.short}
              {cities.length > 0 && <> across {joinList(cities.map((c) => c.name))}</>}
              {(k.ipu || k["ncr-private"] || k.deemed) && <>: {joinList([k.ipu ? `${k.ipu} IPU-affiliated` : "", k["ncr-private"] ? `${k["ncr-private"]} private` : "", k.deemed ? `${k.deemed} deemed` : ""].filter(Boolean))}</>}.
              Programme lists come from the colleges&apos; official pages; confirm that the specific programme and intake are active for {ADMISSION_YEAR}.
            </p>
          </div>
          <aside className="card h-fit min-w-0" aria-label={`${def.short} at a glance`}>
            <h2 className="!text-[17px]">At a glance</h2>
            <dl className="mt-2 space-y-2 text-[14.5px]">
              <div><dt className="font-semibold text-[var(--navy)]">Level</dt><dd className="text-slate-700">{def.level === "UG" ? "Undergraduate" : "Postgraduate"}</dd></div>
              <div><dt className="font-semibold text-[var(--navy)]">Duration</dt><dd className="text-slate-700">{def.duration}</dd></div>
              <div><dt className="font-semibold text-[var(--navy)]">Entrance routes</dt>
                <dd className="text-slate-700">{examLinks.map((e, i) => <span key={e.slug}>{i > 0 && ", "}<Link href={`/exams/${e.slug}`} className="font-semibold text-[var(--red,#E0243A)] underline">{e.label}</Link></span>)}, or the college&apos;s own process</dd></div>
              <div><dt className="font-semibold text-[var(--navy)]">Colleges listed</dt><dd className="text-slate-700">{colleges.length}</dd></div>
            </dl>
          </aside>
        </div>

        <section className="mt-10" aria-labelledby="c-list-h">
          <h2 id="c-list-h" className={`${h2} mb-4`}>{def.short} colleges in Delhi-NCR</h2>
          <CollegeFilterList items={items} cityFilter emptyHint="No colleges match this filter." />
        </section>

        {comboCities.length > 0 && (
          <LinkGrid
            id="by-city"
            title={`${def.short} colleges by city`}
            items={comboCities.map((c) => {
              const g = d.allCities.find((x) => x.slug === c.city)!;
              return { label: `${def.short} colleges in ${g.name}`, href: `/colleges/course/${def.slug}/${c.city}`, sub: plural(c.count, "college") };
            })}
          />
        )}

        <div className="mt-10 grid max-w-5xl gap-8 md:grid-cols-2">
          <section aria-labelledby="c-elig-h">
            <h2 id="c-elig-h" className={h2}>Eligibility for {def.short}</h2>
            <ul className={ul}>{def.eligibility.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="mt-3 text-sm text-slate-600">Eligibility and minimum marks differ by university and category. Verify on the official notice or prospectus.</p>
          </section>
          <section aria-labelledby="c-route-h">
            <h2 id="c-route-h" className={h2}>Admission route for {ADMISSION_YEAR}</h2>
            <ul className={ul}>{def.routes.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="mt-3 text-sm text-slate-600">
              Exams: {examLinks.map((e, i) => <span key={e.slug}>{i > 0 && ", "}<Link href={`/exams/${e.slug}`} className="font-semibold text-[var(--red,#E0243A)] underline">{e.label}</Link></span>)}. Dates and accepted scores change every year; check the <Link href="/notices" className="font-semibold text-[var(--red,#E0243A)] underline">latest notices</Link> and the official website.
            </p>
          </section>
          <section aria-labelledby="c-study-h">
            <h2 id="c-study-h" className={h2}>What you study</h2>
            <ul className={ul}>{def.studyAreas.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
          <section aria-labelledby="c-career-h">
            <h2 id="c-career-h" className={h2}>Career and study options after {def.short}</h2>
            <ul className={ul}>{def.careers.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="mt-3 text-sm text-slate-600">Outcomes depend on the college, your skills and the market. No placement is guaranteed.</p>
          </section>
        </div>

        <section className="mt-10 max-w-3xl" aria-labelledby="c-docs-h">
          <h2 id="c-docs-h" className={h2}>Documents typically required</h2>
          <ul className={ul}>{DOCUMENTS.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="mt-3 text-sm text-slate-600">See the full <Link href="/guides/documents-required-for-ipu-admission" className="font-semibold text-[var(--red,#E0243A)] underline">documents checklist</Link> and the <Link href="/guides/ipu-admission-process-2027" className="font-semibold text-[var(--red,#E0243A)] underline">admission process guide</Link>.</p>
        </section>

        <FaqBlock items={faqs} title={`FAQs: ${def.short} admission`} />
        <LandingCta
          title={`Get help with ${def.short} admission`}
          text={`Share your marks and preferred city. A counsellor will help you shortlist ${def.short} colleges and understand the process for ${ADMISSION_YEAR}.`}
          courses={site.enquiryCourses}
          source={`Course Page: ${def.slug}`}
        />

        <LinkGrid
          id="related-courses"
          title="Related courses"
          items={related.map((c) => ({ label: c.name, href: `/colleges/course/${c.slug}`, sub: c.duration }))}
        />
        <LinkGrid
          id="related-cities"
          title="Browse colleges by city"
          items={d.cities.map((c) => ({ label: `Colleges in ${c.name}`, href: `/colleges/city/${c.slug}`, sub: plural(c.colleges.length, "college") }))}
        />
        <p className="note mt-8">Information is for guidance only. Verify eligibility, fees, seats and dates with the college and the official notice. Listing does not imply endorsement.</p>
      </PageShell>
      <PopularLinks siteKey={site.key} />
    </>
  );
}
