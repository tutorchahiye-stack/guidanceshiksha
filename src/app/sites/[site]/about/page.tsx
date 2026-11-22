import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import Image from "next/image";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl, ui } from "@/components/pages/meta";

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

const VALUES = [
  { t: "Honest information", d: "Clear, verified details about colleges, courses and the admission process, without exaggerated claims." },
  { t: "Student-first counselling", d: "Advice based on your interests, budget and goals rather than on any one institution." },
  { t: "Affordable options", d: "Help in finding quality colleges and programmes with low-fee and scholarship options." },
];

export default async function AboutPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const isG = site.key === "guidance";
  const ex = site.key === "guidance" ? null : EXAMS[site.key];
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
      <div className={`${ui.section} grid gap-10 lg:grid-cols-[2fr_1fr]`}>
        <div className={`min-w-0 ${ui.prose}`}>
          {isG ? (
            <>
              <h2 className={ui.h2}>Who we are</h2>
              <p>
                Guidance Shiksha is a brand of <strong>{site.legalEntity}</strong>, established in March 2019. We help students and parents make well-informed decisions about colleges, courses and careers, with a focus on Delhi-NCR and IPU-affiliated institutions.
              </p>
              <p>
                We provide information on colleges and courses, low-fee options, admission guidance and one-to-one counselling, so that students can understand their choices and complete the admission process with confidence.
              </p>
              <h2 className={`${ui.h2} pt-4`}>Leadership</h2>
              <p>The company is led by <strong>A. Jyoti Rajput, Managing Director</strong>, who guides our commitment to transparent and student-centred counselling.</p>
              <h2 className={`${ui.h2} pt-4`}>What we do</h2>
              <ul className="list-disc space-y-1 pl-5">
                <li>College and course information across engineering, management, law, computer applications, media and more.</li>
                <li>Admission guidance and counselling, including documents, deadlines and counselling rounds.</li>
                <li>Updates on university and examination notices.</li>
                <li>Support for scholarship tests run by our group, including the JEE Scholarship (B.Tech) and CUET Scholarship (UG).</li>
              </ul>
            </>
          ) : (
            ex && (
              <>
                <h2 className={ui.h2}>About the test</h2>
                <p>
                  The <strong>{ex.testName}</strong> is a merit-based test for students who aspire to take admission in {ex.programmes}. Students who perform well can be considered for scholarship benefits at participating institutes, and receive guidance on admission.
                </p>
                <p>
                  The test is a {ex.duration} paper with {ex.questions}. Students who have already taken admission can also appear under the Scholarship-Only option.
                </p>
                <h2 className={`${ui.h2} pt-4`}>Our group</h2>
                <p>
                  This test is organised by {site.legalEntity}, the group behind <strong>Guidance Shiksha</strong>. We also run <strong>{ex.sibling.name}</strong> ({ex.sibling.domain}), {ex.sibling.blurb}.
                </p>
                <p>Scholarship slabs and dates are To be announced. Please read the Disclaimer: we are not affiliated with any university, and we do not guarantee admission.</p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link href="/eligibility" className={ui.btnAlt}>Check eligibility</Link>
                  <Link href="/registration" className={ui.btn}>Register now</Link>
                </div>
              </>
            )
          )}
        </div>
        <aside aria-label="Our approach" className="space-y-4">
          {site.home.about.image && (
            <div className="aimg"><Image src={site.home.about.image} alt={site.home.about.imageLabel} width={800} height={600} sizes="(max-width:1024px) 100vw, 360px" loading="lazy" /></div>
          )}
          {VALUES.map((v) => (
            <div key={v.t} className={ui.card}>
              <h3 className={ui.h3}>{v.t}</h3>
              <p className="mt-1 text-sm text-slate-600">{v.d}</p>
            </div>
          ))}
          <Link href="/contact" className={`${ui.btn} w-full`}>Talk to a counsellor</Link>
        </aside>
      </div>
    </>
  );
}
