import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageShell from "@/components/pages/PageShell";
import { JsonLd, breadcrumbLd, crumbs, fmtDate, pageMetadata, siteUrl } from "@/components/pages/meta";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { guidesForSite } from "@/data/seo/guides";
import { ADMISSION_YEAR } from "@/data/seo-landing";
import PopularLinks from "@/components/pages/landing/PopularLinks";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const site = getSiteByKey((await params).site);
  if (!guidesForSite(site.key).length) return { robots: { index: false, follow: true } };
  return pageMetadata(
    (await params).site,
    "/guides",
    `Admission Guides ${ADMISSION_YEAR}: IPU, B.Tech, Courses, Fees & Scholarships`,
    "Free, evergreen guides on IPU admission, counselling, entrance exams, documents, choosing a college or course, fees and scholarships. Reviewed by our editorial team.",
  );
}

export default async function GuidesPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const guides = guidesForSite(site.key);
  if (!guides.length) notFound();
  const cats = Array.from(new Set(guides.map((g) => g.category)));

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Guides", path: "/guides" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Admission guides",
          itemListElement: guides.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/guides/${g.slug}`), name: g.title })),
        }}
      />
      <PageShell
        title={`Admission Guides ${ADMISSION_YEAR}`}
        subtitle="Plain-language guides on admission steps, exams, documents, courses, fees and scholarships."
        crumbs={crumbs({ label: "Guides" })}
      >
        <p className="max-w-3xl text-[15.5px] leading-7 text-slate-700">
          These guides are written by our editorial team and reviewed regularly. They explain how things usually work; for dates, fees and seat rules, always check the official notice. For the newest announcements, see our <Link href="/news" className="font-semibold text-[var(--red,#E0243A)] underline">news</Link> and <Link href="/notices" className="font-semibold text-[var(--red,#E0243A)] underline">notices</Link>.
        </p>
        {cats.map((cat) => (
          <section key={cat} className="mt-8" aria-labelledby={`g-${cat}`}>
            <h2 id={`g-${cat}`} className="text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl">{cat}</h2>
            <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
              {guides.filter((g) => g.category === cat).map((g) => (
                <li key={g.slug} className="min-w-0">
                  <article className="card flex h-full flex-col">
                    <h3 className="!text-[17px] !leading-snug"><Link href={`/guides/${g.slug}`} className="[overflow-wrap:anywhere]">{g.title}</Link></h3>
                    <p className="mt-2 flex-1 text-[14.5px] leading-6 text-slate-600">{g.description}</p>
                    <p className="mt-3 text-[13px] text-slate-500">{g.readMins} min read · Reviewed {fmtDate(g.reviewed)}</p>
                    <Link href={`/guides/${g.slug}`} className="btn ghost mt-3 w-fit">Read guide<span className="sr-only">: {g.short}</span></Link>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/colleges" className="btn">Browse colleges</Link>
          <Link href="/contact" className="btn ghost">Talk to a counsellor</Link>
        </div>
      </PageShell>
      <PopularLinks siteKey={site.key} showGuides={false} />
    </>
  );
}
