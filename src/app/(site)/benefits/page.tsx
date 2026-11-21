import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, requireScholarshipSite, ui } from "@/components/pages/meta";

export async function generateMetadata() {
  const site = await requireScholarshipSite();
  return pageMetadata("/benefits", "Benefits of Applying", `Why apply for the ${EXAMS[site.key].testName}.`);
}

export default async function BenefitsPage() {
  const site = await requireScholarshipSite();
  const e = EXAMS[site.key];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Benefits of Applying", path: "/benefits" }])} />
      <PageHero title="Benefits of Applying" subtitle={e.testName} crumbs={crumbs({ label: "Benefits" })} />
      <div className={ui.section}>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {e.benefits.map((b) => (
            <li key={b.title} className={ui.card}>
              <h2 className={ui.h3}>{b.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{b.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-slate-500">Scholarship slabs: To be announced. Scholarships and admission are not guaranteed; see our Disclaimer.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/registration" className={ui.btn}>Register now</Link>
          <Link href="/eligibility" className={ui.btnAlt}>Eligibility criteria</Link>
        </div>
      </div>
    </>
  );
}
