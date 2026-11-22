import { Suspense } from "react";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getCollegeIndex, getCourseIndex } from "@/server/content/catalog-queries";
import { getNotices } from "@/server/content/notices";
import CollegeExplorer, { CollegeExplorerLive } from "@/components/pages/CollegeExplorer";
import CollegeRail from "@/components/pages/CollegeRail";
import PopularLinks from "@/components/pages/landing/PopularLinks";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";
import "@/styles/colleges.css";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

const TITLE: Record<string, [string, string]> = {
  guidance: ["Colleges in Delhi-NCR: IPU, NCR Private and Deemed Universities", "Filter IPU-affiliated colleges, Delhi-NCR private universities and deemed universities by course, exam, city, pincode, level and approximate fee."],
  jee: ["Engineering Colleges in Delhi-NCR: B.Tech Admission via JEE Main", "Find B.Tech and engineering colleges in Delhi-NCR by branch, city, pincode and approximate fee, with JEE Main eligibility hints."],
  cuet: ["UG Colleges in Delhi-NCR: Admission via CUET (UG)", "Find undergraduate colleges and programmes (BBA, BCA, B.Com, BA, B.Sc, law and more) in Delhi-NCR by course, city and approximate fee."],
};

export const generateMetadata = async ({ params }: SiteParams) => {
  const key = (await params).site;
  const [t, d] = TITLE[key] ?? TITLE.guidance;
  return pageMetadata(key, "/colleges", t, d);
};

/** Statically generated: no server-side searchParams. Filters from the URL are applied client-side (CollegeExplorerLive). */
export default async function CollegesPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const [{ rows, exams }, notices, courseIdx] = await Promise.all([getCollegeIndex(site.key), getNotices(site.key, 14), getCourseIndex(site.key)]);
  const cityCount = new Map<string, number>();
  for (const r of rows) cityCount.set(r.city, (cityCount.get(r.city) ?? 0) + 1);
  const cities = [...cityCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, n]) => ({ label: `${c} (${n})`, href: `/colleges?city=${encodeURIComponent(c)}` }));
  const courses = courseIdx.top.slice(0, 8).map((c) => ({ label: c.short || c.name, href: `/courses/${c.slug}` }));
  const rail = (
    <CollegeRail
      site={site}
      notices={notices.map((n) => ({ id: n.id, title: n.title, date: n.date, url: n.url, source: n.source }))}
      cities={cities}
      courses={courses}
      source="Colleges List"
    />
  );
  const [h1, sub] = site.key === "jee"
    ? ["Engineering Colleges in Delhi-NCR", "B.Tech and engineering colleges. Search by branch, city, pincode or fee, and check JEE Main eligibility."]
    : site.key === "cuet"
      ? ["UG Colleges in Delhi-NCR", "Undergraduate programmes (BBA, BCA, B.Com, BA, B.Sc, law and more). Search by course, city, pincode or fee."]
      : ["Colleges in Delhi-NCR", "IPU colleges, NCR private and deemed universities. Search by college, course, exam, city or pincode."];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Colleges", path: "/colleges" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: h1,
          itemListElement: rows.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/colleges/${c.s}`), name: c.n })),
        }}
      />
      <PageHero title={h1} subtitle={sub} crumbs={crumbs({ label: "Colleges" })} />
      <section style={{ paddingTop: 18 }}>
        <div className="cx-wrap">
          <Suspense fallback={<CollegeExplorer rows={rows} exams={exams} rail={rail} />}>
            <CollegeExplorerLive rows={rows} exams={exams} rail={rail} />
          </Suspense>
          <p className="note" style={{ marginTop: 22 }}>
            Information is collected from the official websites of the colleges and is for guidance only. Fees, seats, programmes and eligibility change every year, so please verify them with the college before you apply. Listing does not imply endorsement or affiliation.
          </p>
        </div>
      </section>
      <PopularLinks siteKey={site.key} />
    </>
  );
}
