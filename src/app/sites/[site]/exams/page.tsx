import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { EXAM_GROUPS } from "@/data/exams-list";
import { isPgExam, isUgExam } from "@/lib/exam-level";
import { getExams } from "@/server/content/directory";
import { getCollegeIndex } from "@/server/content/catalog-queries";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";
import "@/styles/colleges.css";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/exams",
    "Entrance Exams: JEE Main, CUET, IPU CET, NEET, CLAT, CAT and More",
    "Guide to the entrance exams used for admission in Delhi-NCR colleges: eligibility, pattern, documents and official links.",
  );

export default async function ExamsPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const all = await getExams();
  // JEE / CUET sites show only the exams used by the colleges in their scope (plus their own flagship exam).
  let list = all;
  if (site.key !== "guidance") {
    const { exams } = await getCollegeIndex(site.key);
    const keep = new Set([...exams.map((e) => e.slug), site.key === "jee" ? "jee-main" : "cuet-ug"]);
    list = all.filter((e) => keep.has(e.slug));
  }
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Exams", path: "/exams" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Entrance exams",
          itemListElement: list.map((e, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(site, `/exams/${e.slug}`), name: e.name })),
        }}
      />
      <PageHero title="Entrance Exams" subtitle="Know which exam your course needs: eligibility, pattern, documents, official links and colleges accepting it." crumbs={crumbs({ label: "Exams" })} />
      <section style={{ paddingTop: 18 }}>
        <div className="cx-wrap">
          {[
            { id: "ug", title: "UG exams", hint: "After Class 12", test: isUgExam },
            { id: "pg", title: "PG exams", hint: "After graduation", test: isPgExam },
          ].map((lv) => {
            const levelList = list.filter(lv.test);
            if (!levelList.length) return null;
            return (
              <div key={lv.id} className="eh-lv">
                <h2 className="eh-lvh">{lv.title} <small>{lv.hint}</small></h2>
                <div className="eh">
                  {EXAM_GROUPS.map((g) => {
              const items = levelList.filter((e) => e.group === g);
              if (!items.length) return null;
              return (
                <section key={g + lv.id} className="eh-c" aria-labelledby={`eh-${lv.id}-${g.replace(/\W+/g, "")}`}>
                  <h2 id={`eh-${lv.id}-${g.replace(/\W+/g, "")}`}>{g}</h2>
                  <ul>
                    {items.slice(0, 6).map((e) => (
                      <li key={e.slug}><Link href={`/exams/${e.slug}`}><b>{e.name}</b><span>{e.body}</span></Link></li>
                    ))}
                  </ul>
                  {items.length > 6 && (
                    <details className="eh-more">
                      <summary>+{items.length - 6} more exams</summary>
                      <ul>
                        {items.slice(6).map((e) => (
                          <li key={e.slug}><Link href={`/exams/${e.slug}`}><b>{e.name}</b><span>{e.body}</span></Link></li>
                        ))}
                      </ul>
                    </details>
                  )}
                </section>
              );
            })}
                </div>
              </div>
            );
          })}
          <p className="note" style={{ marginTop: 16 }}>
            Exam dates, patterns and eligibility change every year. We do not publish dates here; check the official website of each exam and our <Link href="/notices" className="font-semibold text-[var(--red)] underline">notices page</Link> for the latest updates.
          </p>
          <div className="center">
            <button type="button" className="btn" data-enq="Entrance exam guidance">Get free exam guidance</button>
          </div>
        </div>
      </section>
    </>
  );
}
