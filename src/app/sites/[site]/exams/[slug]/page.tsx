import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/layout/PageHero";
import { Icon } from "@/components/ui/Icon";
import EnquiryForm from "@/components/pages/EnquiryForm";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { EXAMS_LIST } from "@/data/exams-list";
import { getExam } from "@/server/content/directory";
import { getCollegesForExam } from "@/server/content/catalog-queries";
import { getNotices } from "@/server/content/notices";
import CollegeRow from "@/components/pages/CollegeRow";
import "@/styles/colleges.css";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; slug: string }> };

export function generateStaticParams() {
  return EXAMS_LIST.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const e = await getExam(slug);
  if (!e) return {};
  return pageMetadata((await params).site, `/exams/${e.slug}`, `${e.name}: Eligibility, Pattern, Documents & Dates`, `${e.full} conducted by ${e.body}. Eligibility, exam pattern, documents required and official website.`);
}

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "conducting", label: "Conducting body" },
  { id: "admission", label: "Admission basis" },
  { id: "eligibility", label: "Eligibility" },
  { id: "documents", label: "Documents required" },
  { id: "pattern", label: "Exam pattern" },
  { id: "dates", label: "Important dates" },
  { id: "official", label: "Official website" },
  { id: "colleges", label: "Colleges accepting it" },
];

export default async function ExamDetail({ params }: Params) {
  const { slug } = await params;
  const e = await getExam(slug);
  if (!e) notFound();
  const site = getSiteByKey((await params).site);
  const related = (await Promise.all(e.related.map((s) => getExam(s)))).filter((x): x is NonNullable<typeof x> => !!x);
  const [accepting, allNotices] = await Promise.all([getCollegesForExam(site.key, e.slug), getNotices(site.key, 60)]);
  const key = e.name.replace(/\s*\(.*$/, "").split("/")[0].trim().toLowerCase();
  const examNotices = allNotices.filter((n) => n.title.toLowerCase().includes(key)).slice(0, 3);
  const findHref = `/colleges?exam=${e.slug}`;

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Exams", path: "/exams" }, { name: e.name, path: `/exams/${e.slug}` }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${e.name} (${e.full})`,
          url: siteUrl(site, `/exams/${e.slug}`),
          description: e.short,
          about: { "@type": "Thing", name: e.full },
        }}
      />
      <PageHero title={e.name} subtitle={e.full} crumbs={crumbs({ label: "Exams", href: "/exams" }, { label: e.name })}>
        <div className="chips">
          <span className="chip">{e.level}</span>
          <span className="chip">{e.mode}</span>
        </div>
        <div className="acts">
          <button type="button" className="btn yel" data-enq={e.name}>Enquire Now</button>
          <Link href={findHref} className="btn out">Find colleges</Link>
        </div>
      </PageHero>

      <section>
        <div className="wrap grid items-start gap-6 min-[1100px]:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="side order-2 min-[1100px]:order-1" aria-label="Exam quick links">
            <nav className="card hidden min-[1100px]:block" aria-label="Sections">
              <h3>On this page</h3>
              <ul className="bl">{SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.label}</a></li>)}</ul>
            </nav>
            <div className="card">
              <h3>Quick facts</h3>
              <table className="kf">
                <tbody>
                  <tr><td>Conducted by</td><td>{e.body}</td></tr>
                  <tr><td>Level</td><td>{e.level}</td></tr>
                  <tr><td>Mode</td><td>{e.mode}</td></tr>
                </tbody>
              </table>
            </div>
            <div id="enquire" className="scroll-mt-24">
              <EnquiryForm compact courses={[e.name]} defaultCourse={e.name} heading={`Enquire about ${e.name}`} />
            </div>
            <div className="card hp">
              <h3>Apply / Register Now</h3>
              <p className="text-[14.5px] text-[#dbe5fb]">Register with us for free counselling and admission guidance.</p>
              <Link href="/registration" className="btn yel mt-3 w-full">Apply / Register Now</Link>
            </div>
          </aside>

          <div className="cnt2 order-1 min-w-0 min-[1100px]:order-2">
            <nav aria-label="Sections" className="-mx-1 mb-4 overflow-x-auto min-[1100px]:hidden">
              <ul className="flex gap-2 px-1 pb-1">{SECTIONS.map((s) => <li key={s.id} className="flex-none"><a href={`#${s.id}`} className="chip !whitespace-nowrap">{s.label}</a></li>)}</ul>
            </nav>

            <section id="about" className="scroll-mt-24" aria-labelledby="h-about">
              <h2 id="h-about">About {e.name}</h2>
              <p>{e.about}</p>
            </section>

            <section id="conducting" className="scroll-mt-24" aria-labelledby="h-conducting">
              <h2 id="h-conducting">Conducting body</h2>
              <p>{e.body}</p>
            </section>

            <section id="admission" className="scroll-mt-24" aria-labelledby="h-admission">
              <h2 id="h-admission">Admission basis: courses and colleges</h2>
              <ul className="bl">{e.usedFor.map((u) => <li key={u}>{u}</li>)}</ul>
              <p><Link href={findHref} className="font-semibold text-[var(--red)] underline">Browse related colleges</Link> or <Link href="/courses" className="font-semibold text-[var(--red)] underline">see courses by department</Link>.</p>
            </section>

            <section id="eligibility" className="scroll-mt-24" aria-labelledby="h-eligibility">
              <h2 id="h-eligibility">Eligibility criteria</h2>
              <ul className="bl">{e.eligibility.map((u) => <li key={u}>{u}</li>)}</ul>
            </section>

            <section id="documents" className="scroll-mt-24" aria-labelledby="h-documents">
              <h2 id="h-documents">Documents required</h2>
              <ul className="bl">{e.documents.map((u) => <li key={u}>{u}</li>)}</ul>
              <p className="note">Keep scanned copies ready in the size and format given in the official notification.</p>
            </section>

            <section id="pattern" className="scroll-mt-24" aria-labelledby="h-pattern">
              <h2 id="h-pattern">Exam pattern</h2>
              <ul className="bl">{e.pattern.map((u) => <li key={u}>{u}</li>)}</ul>
            </section>

            <section id="dates" className="scroll-mt-24" aria-labelledby="h-dates">
              <h2 id="h-dates">Important dates</h2>
              <ul className="bl">
                <li>Registration, admit card, exam and result dates are announced by the conducting body each year.</li>
                <li><strong>Check the official notice</strong> for the current schedule.</li>
                {examNotices.map((n) => <li key={n.id}>{/^https?:/i.test(n.url) ? <a href={n.url} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--blue)] underline">{n.title}</a> : <Link href={n.url} className="text-[var(--blue)] underline">{n.title}</Link>}</li>)}
              </ul>
              <p className="flex flex-wrap gap-3">
                <Link href="/notices" className="btn ghost">Latest notices</Link>
                <a href={e.website} target="_blank" rel="noopener noreferrer nofollow" className="btn ghost">Official notice<span className="sr-only"> (opens in a new tab)</span></a>
              </p>
            </section>

            <section id="official" className="scroll-mt-24" aria-labelledby="h-official">
              <h2 id="h-official">Official website</h2>
              <p>
                <a href={e.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 font-semibold text-[var(--blue)] underline [overflow-wrap:anywhere]">
                  <Icon n="arrow" />{e.website.replace(/^https?:\/\//, "")}<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
              <div className="note">
                Please verify on the official site: exam pattern, eligibility and dates can change every year.
                {e.verify.length > 0 && (
                  <ul className="bl mt-2">{e.verify.map((v) => <li key={v}>{v}</li>)}</ul>
                )}
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <button type="button" className="btn" data-enq={e.name}>Enquire about {e.name}</button>
                <Link href={findHref} className="btn ghost">Find colleges</Link>
              </div>
            </section>

            <section id="colleges" className="scroll-mt-24" aria-labelledby="h-colleges">
              <h2 id="h-colleges">Colleges accepting {e.name}</h2>
              {accepting.length > 0 ? (
                <>
                  <ul className="cx-list" style={{ marginTop: 0 }}>{accepting.slice(0, 10).map((r) => <li key={r.s}><CollegeRow r={r} showExams={false} /></li>)}</ul>
                  <p className="mt-3"><Link href={findHref} className="font-semibold text-[var(--red)] underline">See all {accepting.length} colleges with filters</Link></p>
                  {accepting.some((r) => r.exD) && <p className="note">Shown by the usual admission route of each college type. Verify the accepted exams on the college&apos;s official website.</p>}
                </>
              ) : (
                <p>No college in our directory is linked to this exam yet. <button type="button" className="font-semibold text-[var(--red)] underline" data-enq={e.name}>Ask a counsellor</button>.</p>
              )}
            </section>

            {related.length > 0 && (
              <section aria-labelledby="h-rel">
                <h2 id="h-rel">Related exams</h2>
                <div className="pcards">
                  {related.map((r) => (
                    <Link key={r.slug} href={`/exams/${r.slug}`} className="pc"><span><b>{r.name}</b><span>{r.body}</span></span></Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
