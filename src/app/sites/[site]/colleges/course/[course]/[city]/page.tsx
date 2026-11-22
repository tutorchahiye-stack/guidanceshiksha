import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageShell from "@/components/pages/PageShell";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getRowsFor } from "@/server/content/catalog-queries";
import { ADMISSION_YEAR, MIN_COMBO_COLLEGES, cityOf, collegesForCourse, comboFaqs, comboIntro, plural } from "@/data/seo-landing";
import { getCourseDef } from "@/data/seo/courses";
import { loadLanding } from "@/lib/seo/landing";
import CollegeFilterList from "@/components/pages/landing/CollegeFilterList";
import FaqBlock from "@/components/pages/landing/FaqBlock";
import LandingCta from "@/components/pages/landing/LandingCta";
import LinkGrid from "@/components/pages/landing/LinkGrid";
import PopularLinks from "@/components/pages/landing/PopularLinks";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; course: string; city: string }> };

export async function generateStaticParams() {
  // Programmatic landing pages exist on the Guidance site only: bottom-up params (site + segment) so no other site prerenders them.
  const d = await loadLanding();
  return d.combos.map((c) => ({ site: "guidance", course: c.course, city: c.city }));
}

async function resolve(siteKey: string, courseSlug: string, citySlug: string) {
  const site = getSiteByKey(siteKey);
  const def = getCourseDef(courseSlug);
  if (site.key !== "guidance" || !def) return null;
  const d = await loadLanding();
  const g = d.allCities.find((c) => c.slug === citySlug);
  if (!g) return null;
  const list = collegesForCourse(g.colleges, def);
  if (list.length < MIN_COMBO_COLLEGES) return null;
  return { site, d, def, g, list };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { site: siteKey, course, city } = await params;
  const r = await resolve(siteKey, course, city);
  if (!r) return { robots: { index: false, follow: true } };
  const { def, g, list } = r;
  return pageMetadata(
    siteKey,
    `/colleges/course/${def.slug}/${g.slug}`,
    `${def.short} Colleges in ${g.name} ${ADMISSION_YEAR}: Fees & Admission`,
    `${plural(list.length, "college")} offering ${def.short} in ${g.name}: eligibility, ${def.duration}, admission route and approximate fees. Compare and get free counselling.`,
  );
}

export default async function ComboPage({ params }: Params) {
  const { site: siteKey, course, city } = await params;
  const r = await resolve(siteKey, course, city);
  if (!r) notFound();
  const { site, d, def, g, list } = r;
  const path = `/colleges/course/${def.slug}/${g.slug}`;
  const intro = comboIntro(def, g, list);
  const faqs = comboFaqs(def, g, list);
  const sameCourse = d.combos.filter((c) => c.course === def.slug && c.city !== g.slug);
  const sameCity = d.combos.filter((c) => c.city === g.slug && c.course !== def.slug);
  const h2 = "text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl";
  const ul = "mt-3 list-disc space-y-1.5 pl-5 text-[15.5px] leading-7 text-slate-700";
  const nameOf = (slug: string) => d.allCities.find((c) => c.slug === slug)?.name ?? slug;
  const courseShort = (slug: string) => getCourseDef(slug)?.short ?? slug;

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Courses", path: "/courses" }, { name: def.short, path: `/colleges/course/${def.slug}` }, { name: g.name, path }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `${def.short} colleges in ${g.name}`,
          itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/colleges/${c.slug}`), name: c.name })),
        }}
      />
      <PageShell
        title={`${def.short} Colleges in ${g.name} ${ADMISSION_YEAR}: Fees, Eligibility & Admission`}
        subtitle={`${plural(list.length, "college")} offering ${def.name} in ${g.name} · ${def.duration}`}
        crumbs={crumbs({ label: "Courses", href: "/courses" }, { label: def.short, href: `/colleges/course/${def.slug}` }, { label: g.name })}
        actions={[{ label: "Get free counselling", href: "#enquire", variant: "yel" }]}
      >
        <div className="max-w-3xl space-y-3 text-[15.5px] leading-7 text-slate-700">
          {intro.map((t, i) => <p key={i}>{t}</p>)}
          <p>
            Read the full <Link href={`/colleges/course/${def.slug}`} className="font-semibold text-[var(--red,#E0243A)] underline">{def.short} course guide</Link> or see all <Link href={`/colleges/city/${g.slug}`} className="font-semibold text-[var(--red,#E0243A)] underline">colleges in {g.name}</Link>.
          </p>
        </div>

        <section className="mt-8" aria-labelledby="cc-list-h">
          <h2 id="cc-list-h" className={`${h2} mb-4`}>{def.short} colleges in {g.name}</h2>
          <CollegeFilterList items={await getRowsFor(list)} />
        </section>

        <div className="mt-10 grid max-w-5xl gap-8 md:grid-cols-2">
          <section aria-labelledby="cc-elig-h">
            <h2 id="cc-elig-h" className={h2}>Eligibility</h2>
            <ul className={ul}>{def.eligibility.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
          <section aria-labelledby="cc-route-h">
            <h2 id="cc-route-h" className={h2}>Admission route</h2>
            <ul className={ul}>{def.routes.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="mt-3 text-sm text-slate-600">Verify dates and accepted scores on the official notice before applying.</p>
          </section>
        </div>

        <FaqBlock items={faqs} title={`FAQs: ${def.short} in ${g.name}`} />
        <LandingCta
          title={`Looking for ${def.short} in ${g.name}?`}
          text="Share your marks and budget. We will help you compare these colleges and prepare for the admission process."
          courses={site.enquiryCourses}
          defaultCourse={site.enquiryCourses.find((c) => c.toLowerCase().includes(def.short.toLowerCase().split(" ")[0])) ?? ""}
          source={`Course+City Page: ${def.slug} / ${g.slug}`}
        />

        <LinkGrid id="same-course" title={`${def.short} colleges in other cities`} items={sameCourse.map((c) => ({ label: `${def.short} colleges in ${nameOf(c.city)}`, href: `/colleges/course/${def.slug}/${c.city}`, sub: plural(c.count, "college") }))} />
        <LinkGrid id="same-city" title={`Other courses in ${g.name}`} items={sameCity.map((c) => ({ label: `${courseShort(c.course)} colleges in ${g.name}`, href: `/colleges/course/${c.course}/${g.slug}`, sub: plural(c.count, "college") }))} />
        <p className="note mt-8">Information is for guidance only. Verify eligibility, fees, seats and dates with the college and the official notice.</p>
      </PageShell>
      <PopularLinks siteKey={site.key} />
    </>
  );
}
