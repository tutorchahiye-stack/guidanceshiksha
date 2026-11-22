import { Suspense } from "react";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getCourseIndex } from "@/server/content/catalog-queries";
import CourseIndex, { CourseIndexLive } from "@/components/pages/CourseIndex";
import LandingCta from "@/components/pages/landing/LandingCta";
import PopularLinks from "@/components/pages/landing/PopularLinks";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";
import "@/styles/colleges.css";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

const TITLE: Record<string, [string, string]> = {
  guidance: ["All Courses by Department: Engineering, Management, Law, Medical and More", "Department-wise list of all courses in IPU-affiliated, Delhi-NCR private and deemed universities. Search a course and see eligibility, exams and colleges."],
  jee: ["Engineering Courses (B.Tech, M.Tech) in Delhi-NCR", "All engineering courses and branches with eligibility, JEE Main route and colleges offering them in Delhi-NCR."],
  cuet: ["UG Courses (BBA, BCA, B.Com, BA, B.Sc, Law) in Delhi-NCR", "All undergraduate courses with eligibility, CUET route and colleges offering them in Delhi-NCR."],
};

export const generateMetadata = async ({ params }: SiteParams) => {
  const key = (await params).site;
  const [t, d] = TITLE[key] ?? TITLE.guidance;
  return pageMetadata(key, "/courses", t, d);
};

export default async function CoursesPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const { depts, top, total } = await getCourseIndex(site.key);
  const sub = site.key === "jee" ? "B.Tech, M.Tech and engineering branches. Search and open a course for eligibility, exams and colleges."
    : site.key === "cuet" ? "Undergraduate courses. Search and open a course for eligibility, exams and colleges."
      : "Search any course, or browse by department. Open a course for eligibility, exams and colleges.";
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Courses", path: "/courses" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Courses",
          itemListElement: depts.flatMap((d) => d.courses).slice(0, 200).map((c, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/courses/${c.slug}`), name: c.name })),
        }}
      />
      <PageHero title={site.key === "jee" ? "Engineering Courses" : site.key === "cuet" ? "UG Courses" : "Courses by Department"} subtitle={sub} crumbs={crumbs({ label: "Courses" })} />
      <section style={{ paddingTop: 18 }}>
        <div className="cx-wrap">
          {total === 0 ? (
            <p className="note">Course list is being updated. Please check back soon or enquire.</p>
          ) : (
            <Suspense fallback={<CourseIndex depts={depts} top={top} />}>
              <CourseIndexLive depts={depts} top={top} />
            </Suspense>
          )}
          <p className="note" style={{ marginTop: 16 }}>The number on the right of a course is the colleges in our directory offering it. Eligibility, seats and fees change every year, so confirm with the college and the official notification.</p>
          <LandingCta title="Not sure which course to choose?" text="Tell us your Class 12 stream, marks and budget. A counsellor will suggest courses and colleges." courses={site.enquiryCourses} source="Courses Page" />
        </div>
      </section>
      <PopularLinks siteKey={site.key} />
    </>
  );
}
