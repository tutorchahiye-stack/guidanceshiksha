import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageHero from "@/components/layout/PageHero";
import { CourseJsonLd } from "@/components/seo/StructuredData";
import { getSiteByKey } from "@/lib/site";
import { baseOf } from "@/lib/college-index";
import { getAllCourseSlugs, getCourseDetail } from "@/server/content/catalog-queries";
import { getNotices } from "@/server/content/notices";
import CourseSidebar, { type SideSection } from "@/components/pages/CourseSidebar";
import CollegeRail from "@/components/pages/CollegeRail";
import CollegeFilterList from "@/components/pages/landing/CollegeFilterList";
import FaqBlock, { type FaqItem } from "@/components/pages/landing/FaqBlock";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";
import "@/styles/colleges.css";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; slug: string }> };

export async function generateStaticParams() {
  return (await getAllCourseSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { site, slug } = await params;
  const d = await getCourseDetail(getSiteByKey(site).key, slug);
  if (!d) return { robots: { index: false, follow: true } };
  const c = d.course;
  return pageMetadata(site, `/courses/${c.slug}`,
    `${c.name}: Eligibility, Exams & Top Colleges in Delhi-NCR`,
    `${c.name}${c.duration ? ` (${c.duration})` : ""} in ${c.dept}. Eligibility, accepted entrance exams${d.colleges.length ? `, ${d.colleges.length} colleges offering it` : ""} and free counselling.`);
}

export default async function CourseDetail({ params }: Params) {
  const { site: siteKey, slug } = await params;
  const site = getSiteByKey(siteKey);
  const d = await getCourseDetail(site.key, slug);
  if (!d) notFound();
  const { course: c, dept, def } = d;
  const notices = await getNotices(site.key, 14);

  const sections: SideSection[] = [
    { id: "overview", label: "What it is" },
    { id: "eligibility", label: "Eligibility" },
    ...(d.exams.length ? [{ id: "exams", label: "Accepted exams" }] : []),
    { id: "colleges", label: "Top colleges" },
    ...(d.related.length ? [{ id: "related", label: "Related courses" }] : []),
    { id: "faq", label: "FAQ" },
  ];

  const overview = [
    ...(d.description ? [d.description] : dept.blurb ? [dept.blurb] : []),
    ...(c.duration ? [`Duration: ${c.duration}.`] : []),
    `Level: ${c.level}. Department: ${dept.title}.`,
    ...(def?.studyAreas.length ? [`You study: ${def.studyAreas.slice(0, 4).join("; ")}.`] : []),
    ...(def?.careers.length ? [`After this: ${def.careers.slice(0, 3).join("; ")}.`] : []),
  ];
  const faqs: FaqItem[] = [
    ...(def?.faqs.slice(0, 3) ?? []),
    ...(def?.faqs.length ? [] : [
      { q: `What is the eligibility for ${c.short || c.name}?`, a: d.eligibility.slice(0, 2).join(" ") || "Eligibility is set by the college and the university. Please check the official notice." },
      { q: `Which exam is needed for ${c.short || c.name}?`, a: d.exams.length ? `Common routes: ${d.exams.map((e) => e.name).join(", ")}. Confirm the route with the college you choose.` : "It depends on the college. Many colleges admit on Class 12 or graduation marks; others use an entrance test." },
    ]),
  ];

  const cities = new Map<string, number>();
  for (const r of d.colleges) cities.set(r.city, (cities.get(r.city) ?? 0) + 1);
  const cityLinks = [...cities.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([x, n]) => ({ label: `${x} (${n})`, href: `/colleges?course=${encodeURIComponent(baseOf(c.name))}&city=${encodeURIComponent(x)}` }));
  const relLinks = d.related.slice(0, 6).map((x) => ({ label: x.short || x.name, href: `/courses/${x.slug}` }));
  const findHref = `/colleges?course=${encodeURIComponent(baseOf(c.name))}`;

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Courses", path: "/courses" }, { name: c.short || c.name, path: `/courses/${c.slug}` }])} />
      <CourseJsonLd site={site} course={{ name: c.name, description: overview[0] ?? c.name, path: `/courses/${c.slug}` }} />
      <PageHero title={c.name} subtitle={dept.title} crumbs={crumbs({ label: "Courses", href: "/courses" }, { label: c.short || c.name })}>
        <div className="chips">
          <span className="chip">{c.level}</span>
          {c.duration && <span className="chip">{c.duration}</span>}
          <span className="chip">{dept.title}</span>
          {d.colleges.length > 0 && <span className="chip">{d.colleges.length} colleges</span>}
        </div>
        <div className="acts">
          <button type="button" className="btn yel" data-enq={c.name}>Enquire Now</button>
          <Link href={findHref} className="btn out">Find colleges</Link>
        </div>
      </PageHero>

      <section style={{ paddingTop: 20 }}>
        <div className="cx-wrap">
          <div className="cd has-rail">
            <CourseSidebar
              sections={sections}
              facts={[["Level", c.level], ["Duration", c.duration ?? "Varies"], ["Department", dept.title], ["Colleges", String(d.colleges.length)], ...(c.code ? ([["IPU CET code", c.code]] as [string, string][]) : [])]}
            />

            <div>
              <nav className="cd-nav" aria-label="Sections">{sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.label}</a>)}</nav>

              <section id="overview" className="cd-sec" aria-labelledby="h-overview">
                <h2 id="h-overview">What is {c.short || c.name}?</h2>
                <ul className="cd-bl">{overview.map((t) => <li key={t}>{t}</li>)}</ul>
              </section>

              <section id="eligibility" className="cd-sec" aria-labelledby="h-eligibility">
                <h2 id="h-eligibility">Eligibility</h2>
                <ul className="cd-bl">
                  {d.eligibility.length ? d.eligibility.map((t) => <li key={t}>{t}</li>) : <li>Check the official admission notice of the college for exact eligibility.</li>}
                  <li>Minimum marks and subjects differ by college. Verify before applying.</li>
                </ul>
              </section>

              {d.exams.length > 0 && (
                <section id="exams" className="cd-sec" aria-labelledby="h-exams">
                  <h2 id="h-exams">Accepted exams</h2>
                  <ul className="cd-bl">
                    {d.exams.map((e) => <li key={e.slug}><Link href={`/exams/${e.slug}`} className="font-semibold text-[var(--red)] underline">{e.name}</Link>{e.elig ? `: ${e.elig}` : ""}</li>)}
                    {def?.routes.slice(0, 2).map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </section>
              )}

              <section id="colleges" className="cd-sec" aria-labelledby="h-colleges">
                <h2 id="h-colleges">Top colleges for {c.short || c.name}</h2>
                {d.colleges.length > 0 ? (
                  <>
                    <CollegeFilterList items={d.colleges} cityFilter emptyHint="No colleges match this filter." />
                    <p style={{ marginTop: 10 }}><Link href={findHref} className="font-semibold text-[var(--red)] underline">Filter all colleges for this course</Link></p>
                  </>
                ) : (
                  <ul className="cd-bl"><li>No college in our directory lists this course yet. <button type="button" className="font-semibold text-[var(--red)] underline" data-enq={c.name}>Ask a counsellor</button> for options.</li></ul>
                )}
              </section>

              {d.related.length > 0 && (
                <section id="related" className="cd-sec" aria-labelledby="h-related">
                  <h2 id="h-related">Related courses</h2>
                  <ul className="cw-links">{d.related.map((x) => <li key={x.slug}><Link href={`/courses/${x.slug}`}>{x.short || x.name}</Link></li>)}</ul>
                </section>
              )}

              <div className="cd-sec" style={{ padding: 0, border: 0, background: "none" }}>
                <FaqBlock items={faqs} title={`${c.short || c.name}: quick answers`} />
              </div>
            </div>

            <div className="cx-rail-in">
              <CollegeRail
                site={site}
                notices={notices.map((n) => ({ id: n.id, title: n.title, date: n.date, url: n.url, source: n.source }))}
                cities={cityLinks}
                courses={relLinks}
                enquiryHeading={`Enquire about ${c.short || c.name}`}
                source={`Course Enquiry: ${c.slug}`}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
