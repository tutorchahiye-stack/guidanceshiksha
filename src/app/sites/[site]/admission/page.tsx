import Link from "next/link";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import PageShell from "@/components/pages/PageShell";
import AdmissionNav from "@/components/pages/AdmissionNav";
import CtaBand from "@/components/pages/CtaBand";
import StepCards from "@/components/pages/StepCards";
import { Icon } from "@/components/ui/Icon";
import { getProcessSteps } from "@/data/admission";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/admission", "Admission", "Admission process, fee structure and instructions: everything you need before you register.");

const CARDS = [
  { icon: "cap", title: "Admission process", text: "Six simple steps from choosing a course to confirmation.", href: "/admission/process" },
  { icon: "wallet", title: "Fee structure", text: "Registration, counselling and college fees explained.", href: "/admission/fee-structure" },
  { icon: "filecheck", title: "Instructions and documents", text: "Checklist for students appearing in or passed Class 12.", href: "/admission/instructions" },
];

export default async function AdmissionPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const g = site.key === "guidance";
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Admission", path: "/admission" }])} />
      <PageShell
        title="Admission"
        subtitle={g ? "Clear, honest guidance for admission to IPU-affiliated and Delhi-NCR colleges." : `Everything about applying for the ${site.name} test, in one place.`}
        crumbs={crumbs({ label: "Admission" })}
        actions={[{ label: "Register Now", href: "/registration", variant: "yel" }, { label: "Enquire Now", href: "/contact", variant: "out" }]}
      >
        <AdmissionNav />
        <ul className="grid gap-4 sm:grid-cols-3">
          {CARDS.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className={`${ui.card} flex h-full min-w-0 flex-col gap-2 transition hover:-translate-y-0.5 hover:border-[var(--navy,#0B2559)]`}>
                <span className="ib" aria-hidden><Icon n={c.icon} /></span>
                <h2 className="text-base font-semibold text-[var(--navy,#0B2559)]">{c.title}</h2>
                <p className="flex-1 text-sm text-slate-600">{c.text}</p>
                <span className="text-sm font-semibold text-[var(--accent,#E0243A)]">View &rarr;</span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className={`${ui.h2} mt-12 mb-4`}>How admission works</h2>
        <StepCards steps={getProcessSteps(site.key)} />
        <p className="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
          {g ? "We provide counselling and application support. Admission, seat allotment and fees are decided by the university or college." : "Dates, fees and scholarship slabs are To be announced; check the official notice and this website for updates."} See our <Link className="font-semibold underline" href="/disclaimer">Disclaimer</Link>.
        </p>
        <CtaBand />
      </PageShell>
    </>
  );
}
