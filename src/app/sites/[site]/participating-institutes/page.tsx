import { getSiteByKey, type SiteParams } from "@/lib/site";
import Link from "next/link";
import PageShell from "@/components/pages/PageShell";
import CtaBand from "@/components/pages/CtaBand";
import Bullets from "@/components/pages/Bullets";
import { InstitutesGrid } from "@/components/home/InstitutesGrid";
import { getPartnerInstitutes } from "@/server/content/site-content";
import { getAllColleges } from "@/server/content/directory";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/participating-institutes", "Participating Institutes", "Institutes participating in the scholarship test: list of institutes.");

export default async function ParticipatingPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const e = site.key === "guidance" ? undefined : EXAMS[site.key];
  const [inst, colleges] = await Promise.all([getPartnerInstitutes(site.key), getAllColleges()]);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Participating Institutes", path: "/participating-institutes" }])} />
      <PageShell title="Participating Institutes" subtitle={e?.testName ?? "Our partner institutes"} crumbs={crumbs({ label: "Participating Institutes" })} actions={[{ label: "Register Now", href: "/registration", variant: "yel" }, { label: "Enquire Now", href: "/contact", variant: "out" }]}>
        {inst.length > 0 ? (
          <>
            <InstitutesGrid items={inst} detailed known={colleges.map((c) => c.slug)} />
            <p className="note mt-4">Institutes are listed for information. Scholarship terms are decided by each institute: please verify directly with the institute before applying.</p>
          </>
        ) : (
          <div className={ui.card}>
            <h2 className={ui.h3}>List of institutes: To be announced</h2>
            <p className="mt-2 text-sm text-slate-600">We do not list any institute before it is confirmed.</p>
          </div>
        )}
        <h2 className={`${ui.h2} mt-8 mb-3`}>Next steps</h2>
        <Bullets items={["Browse colleges and courses to start shortlisting.", "Check the eligibility criteria and keep your documents ready.", "Register to receive updates."]} />
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/colleges" className={ui.btnAlt}>Browse colleges</Link>
          <Link href="/eligibility" className={ui.btnAlt}>Eligibility</Link>
        </div>
        <CtaBand />
      </PageShell>
    </>
  );
}
