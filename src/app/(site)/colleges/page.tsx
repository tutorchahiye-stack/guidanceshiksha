import { Suspense } from "react";
import PageHero from "@/components/layout/PageHero";
import { getSite } from "@/lib/site";
import { toListItem } from "@/data/colleges";
import { getAllColleges } from "@/server/content/directory";
import CollegeExplorer from "@/components/pages/CollegeExplorer";
import PopularLinks from "@/components/pages/landing/PopularLinks";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";

export const generateMetadata = () =>
  pageMetadata(
    "/colleges",
    "Colleges in Delhi-NCR: IPU, NCR Private and Deemed Universities",
    "Filter IPU-affiliated colleges, Delhi-NCR private universities and deemed universities by course, department, city, level and approximate fee.",
  );

function Skeleton() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-4 py-6" aria-busy="true" aria-label="Loading colleges">
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="h-56 animate-pulse rounded-xl border border-[#e2e8f2] bg-[#eef2f9]" />
      ))}
    </div>
  );
}

export default async function CollegesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const site = await getSite();
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const val = Array.isArray(v) ? v.join(",") : v;
    if (val) qs.set(k, val);
  }
  const initialQs = qs.toString();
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
          <Suspense fallback={<Skeleton />}>
            <CollegeExplorer colleges={items} initialQs={initialQs} />
          </Suspense>
          <p className="note mt-8">
            Information on this site is collected from the official websites of the colleges and is for guidance only. Fees, seats, programmes and eligibility change every year, so please verify them with the college before you apply. Listing does not imply endorsement or affiliation.
          </p>
        </div>
      </section>
      <PopularLinks />
    </>
  );
}
