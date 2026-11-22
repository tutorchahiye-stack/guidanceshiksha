import type { SiteParams } from "@/lib/site";
import Link from "next/link";
import PortalShell from "@/components/pages/PortalShell";
import CtaBand from "@/components/pages/CtaBand";
import { Icon } from "@/components/ui/Icon";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/portal", "Examination Portal", "Admit card, mock test, syllabus, result and scholarship information.");

const GROUPS = [
  { title: "Before the exam", tiles: [
    { icon: "cal", title: "Important dates", text: "Registration, test and result schedule.", href: "/portal/dates" },
    { icon: "file", title: "Exam instructions", text: "Before, during and after the test.", href: "/portal/instructions" },
    { icon: "book", title: "Syllabus & pattern", text: "Sections, topics and exam pattern.", href: "/portal/syllabus" },
    { icon: "filecheck", title: "Sample papers", text: "Practice and previous papers.", href: "/portal/sample-papers" },
    { icon: "play", title: "Mock test", text: "Practise with a timed demo test.", href: "/portal/mock-test" },
    { icon: "filecheck", title: "Admit card", text: "Application number and date of birth.", href: "/portal/admit-card" },
    { icon: "pin", title: "Centre & mode", text: "Where and how the test is held.", href: "/portal/centres" },
  ] },
  { title: "After the exam", tiles: [
    { icon: "check", title: "Answer key", text: "Provisional key and objections.", href: "/portal/answer-key" },
    { icon: "trophy", title: "Result", text: "Check your result with your roll number.", href: "/portal/result" },
    { icon: "award", title: "Score card", text: "View and print your score card.", href: "/portal/scorecard" },
    { icon: "award", title: "Scholarship", text: "Slabs, how it works and how to apply.", href: "/portal/scholarship" },
    { icon: "users", title: "Rank & merit list", text: "Ranks of qualified candidates.", href: "/portal/merit-list" },
    { icon: "cap", title: "Counselling & admission", text: "Steps after the result.", href: "/portal/counselling" },
    { icon: "chat", title: "Helpdesk", text: "Raise a query or grievance.", href: "/portal/helpdesk" },
  ] },
];

export default async function PortalHome({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }])} />
      <PortalShell title="Examination Portal" subtitle={EXAMS[site.key].testName}>
        <div className="space-y-8">
          {GROUPS.map((g) => (
            <section key={g.title}>
              <h2 className={`${ui.h2} mb-3`}>{g.title}</h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.tiles.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className={`${ui.card} flex h-full min-w-0 flex-col gap-2 transition hover:-translate-y-0.5 hover:border-[var(--navy,#0B2559)]`}>
                      <span className="ib" aria-hidden><Icon n={t.icon} /></span>
                      <h3 className="text-base font-semibold text-[var(--navy,#0B2559)]">{t.title}</h3>
                      <p className="text-sm text-slate-600">{t.text}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-6 text-sm text-slate-600">Dates, admit cards and results are To be announced. The pages here show how the portal will work.</p>
        <CtaBand />
      </PortalShell>
    </>
  );
}
