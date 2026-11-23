import { getSiteByKey, type SiteParams } from "@/lib/site";
import PageShell from "@/components/pages/PageShell";
import AdmissionNav from "@/components/pages/AdmissionNav";
import CtaBand from "@/components/pages/CtaBand";
import Bullets from "@/components/pages/Bullets";
import DocChecklist from "@/components/pages/DocChecklist";
import { ALWAYS_DOCS, APPEARING_DOCS, INSTRUCTIONS, PASSED_DOCS } from "@/data/admission";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/admission/instructions", "Admission Instructions & Documents", "Instructions and a documents checklist for students appearing in or having passed Class 12.");

export default async function InstructionsPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Admission", path: "/admission" }, { name: "Instructions", path: "/admission/instructions" }])} />
      <PageShell
        title="Instructions & Documents"
        subtitle="Read these before you fill the form, and tick off your documents."
        crumbs={crumbs({ label: "Admission", href: "/admission" }, { label: "Instructions" })}
        actions={[{ label: "Register Now", href: "/registration", variant: "yel" }, { label: "Enquire Now", href: "/contact", variant: "out" }]}
      >
        <AdmissionNav />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0">
            <h2 className={`${ui.h2} mb-3`}>Documents checklist</h2>
            <DocChecklist always={ALWAYS_DOCS} passed={PASSED_DOCS} appearing={APPEARING_DOCS} />
          </div>
          <div className="min-w-0">
            <h2 className={`${ui.h2} mb-3`}>Instructions</h2>
            <div className={ui.card}><Bullets items={INSTRUCTIONS} /></div>
            {site.key === "jee" && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-slate-800">Registration fee: Rs. 1,450 (inclusive of GST), payable online at the end of the form.</p>}
            <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">The exact list can differ by university and programme. If the official notice asks for more, follow the notice.</p>
          </div>
        </div>
        <CtaBand />
      </PageShell>
    </>
  );
}
