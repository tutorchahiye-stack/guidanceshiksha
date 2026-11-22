import { getSiteByKey, type SiteParams } from "@/lib/site";
import PageShell from "@/components/pages/PageShell";
import AdmissionNav from "@/components/pages/AdmissionNav";
import CtaBand from "@/components/pages/CtaBand";
import StepCards from "@/components/pages/StepCards";
import { getProcessSteps } from "@/data/admission";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/admission/process", "Admission Process", "Step-by-step admission process: choose a course, get counselling, register, upload documents, pay the fee and confirm your seat.");

export default async function ProcessPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const steps = getProcessSteps(site.key);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Admission", path: "/admission" }, { name: "Process", path: "/admission/process" }])} />
      <PageShell
        title="Admission Process"
        subtitle="Follow these steps in order. Keep your documents ready before you start."
        crumbs={crumbs({ label: "Admission", href: "/admission" }, { label: "Process" })}
        actions={[{ label: "Register Now", href: "/registration", variant: "yel" }, { label: "Enquire Now", href: "/contact", variant: "out" }]}
      >
        <AdmissionNav />
        <ol className="mb-8 hidden grid-cols-6 gap-1 lg:grid" aria-hidden>
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-md bg-[var(--navy,#0B2559)] px-2 py-2 text-center text-xs font-semibold text-white">{i + 1}. {s.title.split(" ").slice(0, 2).join(" ")}</li>
          ))}
        </ol>
        <StepCards steps={steps} />
        <h2 className={`${ui.h2} mt-10 mb-3`}>Good to know</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {["Dates and fees are announced by the university or organisers: check the Notices page.", "Keep your application number safe; you will need it to sign in and get your receipt.", "Never pay anyone who promises a guaranteed seat.", "Admission is confirmed only by the institution after you meet the eligibility."].map((t) => (
            <li key={t} className={`${ui.card} text-sm text-slate-700`}>{t}</li>
          ))}
        </ul>
        <CtaBand />
      </PageShell>
    </>
  );
}
