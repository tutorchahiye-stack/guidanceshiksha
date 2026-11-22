import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { Icon } from "@/components/ui/Icon";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { EXAM_GROUPS } from "@/data/exams-list";
import { getExams } from "@/server/content/directory";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/exams",
    "Entrance Exams: JEE Main, CUET, IPU CET, NEET, CLAT, CAT and More",
    "Guide to the entrance exams used for admission in Delhi-NCR colleges: eligibility, pattern, documents and official links.",
  );

export default async function ExamsPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const EXAMS_LIST = await getExams();
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Exams", path: "/exams" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Entrance exams",
          itemListElement: EXAMS_LIST.map((e, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/exams/${e.slug}`), name: e.name })),
        }}
      />
      <PageHero title="Entrance Exams" subtitle="Know which exam your course needs: conducting body, eligibility, pattern and official links." crumbs={crumbs({ label: "Exams" })} />
      <section>
        <div className="wrap">
          {EXAM_GROUPS.map((g) => {
            const list = EXAMS_LIST.filter((e) => e.group === g);
            if (!list.length) return null;
            return (
              <div key={g} className="cgrp">
                <div className="cgrp-h"><h2 className="text-[clamp(18px,2.4vw,23px)]">{g}</h2></div>
                <ul className="lcs">
                  {list.map((e) => (
                    <li key={e.slug} className="flex min-w-0">
                      <Link href={`/exams/${e.slug}`} className="lc w-full">
                        <span className="ib"><Icon n="file" /></span>
                        <h3>{e.name}</h3>
                        <p>{e.short}</p>
                        <span className="text-[13px] text-[var(--muted)]">{e.body}</span>
                        <span className="lc-go">View details <Icon n="arrow" /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <p className="note">
            Exam dates, patterns and eligibility change every year. We do not publish dates here; check the official website of each exam and our <Link href="/notices" className="font-semibold text-[var(--red)] underline">notices page</Link> for the latest updates.
          </p>
          <div className="center">
            <button type="button" className="btn lg" data-enq="Entrance exam guidance">Get free exam guidance</button>
          </div>
        </div>
      </section>
    </>
  );
}
