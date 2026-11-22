import type { SiteParams } from "@/lib/site";
import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, requireScholarshipSite, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export async function generateMetadata({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  const e = EXAMS[site.key];
  return pageMetadata(site.key, "/eligibility", "Eligibility Criteria", `Who can apply for the ${e.testName}: eligibility conditions and documents required.`);
}

export default async function EligibilityPage({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  const e = EXAMS[site.key];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Eligibility Criteria", path: "/eligibility" }])} />
      <PageHero title="Eligibility Criteria" subtitle={e.testName} crumbs={crumbs({ label: "Eligibility" })} />
      <div className={`${ui.section} grid gap-8 lg:grid-cols-2`}>
        <section aria-labelledby="el" className={ui.card}>
          <h2 id="el" className={ui.h2}>Who can apply</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] text-slate-700">
            {e.eligibility.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
        <section aria-labelledby="docs" className={ui.card}>
          <h2 id="docs" className={ui.h2}>Documents to keep ready</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] text-slate-700">
            {e.documents.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="flex flex-wrap gap-3">
          <Link href="/registration" className={ui.btn}>Register now</Link>
          <Link href="/examination" className={ui.btnAlt}>Examination pattern</Link>
          <Link href="/faq" className={ui.btnAlt}>FAQs</Link>
        </div>
      </div>
    </>
  );
}
