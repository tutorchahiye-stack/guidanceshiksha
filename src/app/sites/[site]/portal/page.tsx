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

const TILES = [
  { icon: "filecheck", title: "Admit card", text: "Enter application number and date of birth.", href: "/portal/admit-card" },
  { icon: "play", title: "Mock test", text: "Practise with a timed demo test.", href: "/portal/mock-test" },
  { icon: "book", title: "Syllabus & pattern", text: "Sections, topics and exam pattern.", href: "/portal/syllabus" },
  { icon: "trophy", title: "Result", text: "Check your result with your roll number.", href: "/portal/result" },
  { icon: "award", title: "Scholarship", text: "Slabs, how it works and how to apply.", href: "/portal/scholarship" },
];

export default async function PortalHome({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }])} />
      <PortalShell title="Examination Portal" subtitle={EXAMS[site.key].testName}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TILES.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className={`${ui.card} flex h-full min-w-0 flex-col gap-2 transition hover:-translate-y-0.5 hover:border-[var(--navy,#0B2559)]`}>
                <span className="ib" aria-hidden><Icon n={t.icon} /></span>
                <h2 className="text-base font-semibold text-[var(--navy,#0B2559)]">{t.title}</h2>
                <p className="text-sm text-slate-600">{t.text}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-slate-600">Dates, admit cards and results are To be announced. The pages here show how the portal will work.</p>
        <CtaBand />
      </PortalShell>
    </>
  );
}
