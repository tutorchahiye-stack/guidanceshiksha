import { Suspense } from "react";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { toListItem } from "@/data/colleges";
import { getAllColleges } from "@/server/content/directory";
import CollegeExplorer, { CollegeExplorerLive } from "@/components/pages/CollegeExplorer";
import PopularLinks from "@/components/pages/landing/PopularLinks";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/colleges",
    "Colleges in Delhi-NCR: IPU, NCR Private and Deemed Universities",
    "Filter IPU-affiliated colleges, Delhi-NCR private universities and deemed universities by course, department, city, level and approximate fee.",
  );


/** Statically generated: no server-side searchParams. Filters from the URL are applied client-side (CollegeExplorerLive). */
export default async function CollegesPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const all = await getAllColleges();
  const items = all.map(toListItem);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Colleges", path: "/colleges" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Colleges in Delhi-NCR",
          itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/colleges/${c.slug}`), name: c.name })),
        }}
      />
      <PageHero title="Colleges in Delhi-NCR" subtitle="IPU-affiliated colleges, Delhi-NCR private universities and deemed universities. Filter by course, department, city and approximate fee." crumbs={crumbs({ label: "Colleges" })} />
      <section>
        <div className="wrap">
          <Suspense fallback={<CollegeExplorer colleges={items} />}>
            <CollegeExplorerLive colleges={items} />
          </Suspense>
          <p className="note mt-8">
            Information on this site is collected from the official websites of the colleges and is for guidance only. Fees, seats, programmes and eligibility change every year, so please verify them with the college before you apply. Listing does not imply endorsement or affiliation.
          </p>
        </div>
      </section>
      <PopularLinks siteKey={site.key} />
    </>
  );
}
