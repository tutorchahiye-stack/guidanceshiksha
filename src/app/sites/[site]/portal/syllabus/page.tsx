import type { SiteParams } from "@/lib/site";
import Link from "next/link";
import PortalShell from "@/components/pages/PortalShell";
import Bullets from "@/components/pages/Bullets";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/portal/syllabus", "Syllabus & Exam Pattern", "Exam pattern, sections and syllabus topics.");

export default async function SyllabusPage({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  const e = EXAMS[site.key];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: "Syllabus", path: "/portal/syllabus" }])} />
      <PortalShell title="Syllabus & Exam Pattern" subtitle={e.testName} label="Syllabus">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div className={ui.card}><dt className="text-sm text-slate-500">Duration</dt><dd className="mt-1 text-lg font-bold text-[var(--navy,#0B2559)]">{e.duration}</dd></div>
          <div className={ui.card}><dt className="text-sm text-slate-500">Questions</dt><dd className="mt-1 text-lg font-bold text-[var(--navy,#0B2559)]">{e.questions}</dd></div>
          <div className={ui.card}><dt className="text-sm text-slate-500">Sections</dt><dd className="mt-1 text-lg font-bold text-[var(--navy,#0B2559)]">{e.sections.length}</dd></div>
        </dl>
        <h2 className={`${ui.h2} mt-8 mb-3`}>Pattern</h2>
        <div className={ui.card}><Bullets items={e.pattern} /></div>
        <h2 className={`${ui.h2} mt-8 mb-3`}>{site.key === "jee" ? "Syllabus (JEE Main based)" : "Sections and topics"}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {e.sections.map((s, i) => (
            <div key={s.name} className={`${ui.card} min-w-0`}>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Section {i + 1}</p>
              <h3 className="mt-1 text-base font-semibold text-[var(--navy,#0B2559)]">{s.name}</h3>
              <div className="mt-3"><Bullets items={s.topics} /></div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/portal/mock-test" className={ui.btn}>Try the mock test</Link>
          <Link href="/registration" className={ui.btnAlt}>Register Now</Link>
        </div>
      </PortalShell>
    </>
  );
}
