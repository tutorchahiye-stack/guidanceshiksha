import type { SiteParams } from "@/lib/site";
import Link from "next/link";
import PortalShell from "@/components/pages/PortalShell";
import StepCards from "@/components/pages/StepCards";
import CtaBand from "@/components/pages/CtaBand";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/portal/scholarship", "Scholarship", "Scholarship slabs, how it works and how to apply.");

export default async function PortalScholarshipPage({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  const e = EXAMS[site.key];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: "Scholarship", path: "/portal/scholarship" }])} />
      <PortalShell title="Scholarship" subtitle={e.testName} label="Scholarship">
        <h2 className={`${ui.h2} mb-3`}>Scholarship slabs</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[18rem] text-left text-sm">
            <caption className="sr-only">Scholarship slabs</caption>
            <thead className="bg-slate-50 text-slate-600"><tr><th scope="col" className="px-4 py-3">Score band</th><th scope="col" className="px-4 py-3">Scholarship</th></tr></thead>
            <tbody className="divide-y divide-slate-200">
              {["Band 1", "Band 2", "Band 3"].map((b) => <tr key={b}><th scope="row" className="px-4 py-3 font-medium">{b}</th><td className="px-4 py-3 text-slate-700">To be announced</td></tr>)}
            </tbody>
          </table>
        </div>
        <h2 className={`${ui.h2} mt-8 mb-3`}>How it works</h2>
        <StepCards
          steps={[
            { icon: "userplus", title: "Register", text: "Create your account and complete the application." },
            { icon: "play", title: "Take the test", text: "Appear in the online test. Practise with the mock test first.", cta: { label: "Mock test", href: "/portal/mock-test" } },
            { icon: "trophy", title: "Result and slab", text: "Your result decides your scholarship band, as announced by the organisers." },
          ]}
        />
        <p className="mt-6 text-sm text-slate-600">Scholarships are merit based, decided by participating institutions and not guaranteed. See <Link className="font-semibold underline" href="/disclaimer">Disclaimer</Link>.</p>
        <CtaBand title="Apply for the scholarship test" registerLabel="Apply Now" />
      </PortalShell>
    </>
  );
}
