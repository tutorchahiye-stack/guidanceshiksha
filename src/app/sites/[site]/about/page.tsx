import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl } from "@/components/pages/meta";
import "@/styles/colleges.css";
import "@/styles/pages.css";

/** ISR: static per site, regenerated at most every 86400s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 86400;

export async function generateMetadata({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const d =
    site.key === "guidance"
      ? "Guidance Shiksha is a brand of GIPSM Technology India Pvt Ltd, helping students with college information, admission guidance and counselling since 2019."
      : `About the ${EXAMS[site.key].testName}, an admission and scholarship test by the same group behind Guidance Shiksha.`;
  return pageMetadata(site.key, "/about", "About Us", d);
}

const WHY: { i: "shield" | "users" | "bank" | "cal" | "chat" | "book"; t: string; d: string }[] = [
  { i: "shield", t: "Honest information", d: "Verified details about colleges, courses and admissions, without exaggerated claims." },
  { i: "users", t: "Student-first counselling", d: "Advice based on your interests, budget and goals, not on any one institution." },
  { i: "bank", t: "IPU and Delhi-NCR focus", d: "Deep coverage of GGSIPU affiliated colleges and leading private universities." },
  { i: "cal", t: "Timely updates", d: "Notices, dates and counselling rounds explained in simple words." },
  { i: "chat", t: "Always reachable", d: "Call, WhatsApp or visit us. A counsellor replies to every enquiry." },
  { i: "book", t: "Affordable options", d: "Help finding quality colleges with low-fee and scholarship options." },
];
const TEAM = [
  { n: "A. Jyoti Rajput", r: "Managing Director", b: "Guides our commitment to transparent, student-centred counselling." },
  { n: "Senior Counsellor", r: "Head of Admissions Guidance", b: "Dummy profile: helps students shortlist colleges and plan counselling rounds." },
  { n: "Academic Advisor", r: "Courses and Careers", b: "Dummy profile: explains courses, eligibility and career paths after Class 12." },
  { n: "Student Support Lead", r: "Registration and Support", b: "Dummy profile: supports registration, documents and follow-ups." },
];
const STEPS = ["Register or enquire", "Free counselling call", "Shortlist colleges", "Apply and document help", "Counselling and seat"];
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default async function AboutPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const isG = site.key === "guidance";
  const ex = site.key === "guidance" ? null : EXAMS[site.key];
  const stats = isG
    ? [["2019", "Helping students since"], ["1:1", "Personal counselling"], ["Free", "Admission guidance"], ["Delhi-NCR", "IPU and private colleges"]]
    : [[ex?.duration ?? "-", "Test duration"], ["Merit", "Scholarship based"], ["Free", "Guidance"], ["Online", "Registration"]];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "About Us", path: "/about" }])} />
      {isG && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: site.name,
            legalName: site.legalEntity,
            url: siteUrl(site),
            foundingDate: "2019-03",
            founder: { "@type": "Person", name: "A. Jyoti Rajput", jobTitle: "Managing Director" },
            telephone: site.contact.phones[0],
            email: site.contact.emails[0],
          }}
        />
      )}
      <PageHero title="About Us" subtitle={isG ? "Honest guidance for a confident college decision." : (ex?.testName ?? site.name)} crumbs={crumbs({ label: "About Us" })} />
      <div className="pw">
        <section className="ab-stats" aria-label="At a glance">
          {stats.map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}
        </section>

        <section className="ab-story pw-sec">
          {isG ? (
            <>
              <div>
                <h2>Our story</h2>
                <p>Guidance Shiksha is a brand of <strong>{site.legalEntity}</strong>, established in March 2019. We help students and parents make well-informed decisions about colleges, courses and careers, with a focus on Delhi-NCR and IPU-affiliated institutions.</p>
                <p>We provide college and course information, low-fee options, admission guidance and one-to-one counselling, so students understand their choices and complete admission with confidence.</p>
              </div>
              <div className="ab-mv">
                <div><h3>Mission</h3><p>Make admission guidance honest, simple and affordable for every student.</p></div>
                <div><h3>Vision</h3><p>A trusted first stop for every student choosing a college in Delhi-NCR.</p></div>
              </div>
            </>
          ) : ex && (
            <>
              <div>
                <h2>About the test</h2>
                <p>The <strong>{ex.testName}</strong> is a merit-based test for students who aspire to take admission in {ex.programmes}. Students who perform well can be considered for scholarship benefits at participating institutes, and receive guidance on admission.</p>
                <p>The test is a {ex.duration} paper with {ex.questions}. Students who have already taken admission can also appear under the Scholarship-Only option.</p>
              </div>
              <div className="ab-mv">
                <div><h3>Our group</h3><p>Organised by {site.legalEntity}, the group behind <strong>Guidance Shiksha</strong>. We also run <strong>{ex.sibling.name}</strong> ({ex.sibling.domain}), {ex.sibling.blurb}.</p></div>
                <div><h3>Please note</h3><p>Scholarship slabs and dates are to be announced. We are not affiliated with any university and do not guarantee admission.</p></div>
              </div>
            </>
          )}
        </section>

        <section className="pw-sec" aria-labelledby="ab-why">
          <h2 id="ab-why">Why choose us</h2>
          <ul className="ab-why">
            {WHY.map((w) => <li key={w.t}><span className="ab-ic"><Icon n={w.i} /></span><div><h3>{w.t}</h3><p>{w.d}</p></div></li>)}
          </ul>
        </section>

        {isG && (
          <section className="pw-sec" aria-labelledby="ab-team">
            <h2 id="ab-team">Leadership and team</h2>
            <ul className="ab-team">
              {TEAM.map((t) => (
                <li key={t.n}>
                  <span className="ab-av" aria-hidden="true">{initials(t.n)}</span>
                  <h3>{t.n}</h3>
                  <b>{t.r}</b>
                  <p>{t.b}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="pw-sec" aria-labelledby="ab-proc">
          <h2 id="ab-proc">How we help</h2>
          <ol className="ab-proc">{STEPS.map((t, i) => <li key={t}><span>{i + 1}</span>{t}</li>)}</ol>
        </section>

        <section className="ab-cta pw-sec">
          <div>
            <h2>Ready to plan your admission?</h2>
            <p>Talk to a counsellor for free, or register to get started.</p>
          </div>
          <div className="ab-acts">
            <Link href="/registration" className="btn yel">Register now</Link>
            <Link href="/contact" className="btn out">Talk to a counsellor</Link>
          </div>
        </section>
      </div>
    </>
  );
}
