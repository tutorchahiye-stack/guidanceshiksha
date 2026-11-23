import Link from "next/link";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { EXAMS } from "@/data/exams";
import PageShell from "@/components/pages/PageShell";
import CtaBand from "@/components/pages/CtaBand";
import { Icon } from "@/components/ui/Icon";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/scholarships", "Scholarships", "CUET Scholarship (UG) and JEE Scholarship (B.Tech): private merit-based admission cum scholarship tests.");

const TESTS = {
  cuet: { name: "CUET Scholarship", url: "https://www.cuetscholarship.com", icon: "book", desc: "Common University Admission cum Scholarship Test 2026 for undergraduate programmes.", who: "Class 12 passed or appearing students aiming for BBA, BA, B.Com, BCA, B.Sc and other UG programmes.", format: "3 hours, 90 MCQs, three sections" },
  jee: { name: "JEE Scholarship", url: "https://www.jeescholarship.com", icon: "tool", desc: "Joint Entrance Exam Admission cum Scholarship Test 2026 for B.Tech / B.E. aspirants.", who: "Class 12 passed or appearing students aiming for B.Tech / B.E. admission.", format: "3 hours, 90 MCQs on the JEE Main syllabus" },
} as const;

type K = keyof typeof TESTS;

function TestCard({ k, featured, here }: { k: K; featured?: boolean; here?: boolean }) {
  const t = TESTS[k];
  return (
    <article className={`${ui.card} flex min-w-0 flex-col ${featured ? "border-2 !border-[var(--accent,#E0243A)]" : ""}`}>
      <div className="flex items-center gap-3">
        <span className="ib" aria-hidden><Icon n={t.icon} /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-[var(--navy,#0B2559)]">{t.name}</h2>
          {featured && <span className="text-xs font-semibold uppercase tracking-wide text-[var(--accent,#E0243A)]">Our sister test</span>}
          {here && <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">You are on this site</span>}
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-700">{t.desc}</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div><dt className="font-semibold text-[var(--navy,#0B2559)]">Who it is for</dt><dd className="text-slate-600">{t.who}</dd></div>
        <div><dt className="font-semibold text-[var(--navy,#0B2559)]">Format</dt><dd className="text-slate-600">{t.format}</dd></div>
        <div><dt className="font-semibold text-[var(--navy,#0B2559)]">Scholarship slabs and dates</dt><dd className="text-slate-600">To be announced</dd></div>
      </dl>
      <a href={t.url} target="_blank" rel="noopener noreferrer" className={`${ui.btn} mt-5 w-full sm:w-fit`}>Visit website<span className="sr-only"> (opens in a new tab)</span></a>
    </article>
  );
}

export default async function ScholarshipsPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const g = site.key === "guidance";
  const own = site.key === "guidance" ? null : EXAMS[site.key];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Scholarships", path: "/scholarships" }])} />
      <PageShell
        title="Scholarships"
        subtitle="Two private, merit-based admission cum scholarship tests from our group."
        crumbs={crumbs({ label: "Scholarships" })}
        actions={[{ label: "Register Now", href: "/registration", variant: "yel" }, { label: "Enquire Now", href: "/contact", variant: "out" }]}
      >
        {g ? (
          <div className="grid gap-5 md:grid-cols-2"><TestCard k="cuet" /><TestCard k="jee" /></div>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              <TestCard k={site.key === "jee" ? "cuet" : "jee"} featured />
              <TestCard k={site.key as K} here />
            </div>
            {own && (
              <div className="mt-10">
                <h2 className={`${ui.h2} mb-3`}>About the {own.testName}</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className={ui.card}><p className="text-sm text-slate-500">Duration</p><p className="mt-1 font-bold text-[var(--navy,#0B2559)]">{own.duration}</p></div>
                  <div className={ui.card}><p className="text-sm text-slate-500">Questions</p><p className="mt-1 font-bold text-[var(--navy,#0B2559)]">{own.questions}</p></div>
                  <div className={ui.card}><p className="text-sm text-slate-500">Registration fee</p><p className="mt-1 font-bold text-[var(--navy,#0B2559)]">{own.fee}</p></div>
                </div>
                <p className="mt-4 text-sm text-slate-600">Scholarship slabs: To be announced. See the <Link className="font-semibold underline" href="/portal/scholarship">scholarship details</Link> and <Link className="font-semibold underline" href="/eligibility">eligibility</Link>.</p>
              </div>
            )}
          </>
        )}
        <p className="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">These are private tests, not conducted by the NTA, the Government of India or any university. A scholarship or admission is not guaranteed by participation. See the <Link className="font-semibold underline" href="/disclaimer">Disclaimer</Link>.</p>
        <CtaBand registerLabel="Register Now" />
      </PageShell>
    </>
  );
}
