import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CollegeJsonLd } from "@/components/seo/StructuredData";
import PageHero from "@/components/layout/PageHero";
import { Icon } from "@/components/ui/Icon";
import { getSiteByKey } from "@/lib/site";
import { COLLEGES } from "@/data/colleges";
import { CATEGORY_NAMES, baseOf, feeLabel } from "@/lib/college-index";
import { getCollegeDetail, getCourseIndex, getNearbyColleges } from "@/server/content/catalog-queries";
import { getNotices } from "@/server/content/notices";
import CollegeSidebar, { type SectionLink } from "@/components/pages/CollegeSidebar";
import CollegeRail from "@/components/pages/CollegeRail";
import CollegeRow from "@/components/pages/CollegeRow";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, telLink } from "@/components/pages/meta";
import "@/styles/colleges.css";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; slug: string }> };

export function generateStaticParams() {
  return COLLEGES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { site, slug } = await params;
  const d = await getCollegeDetail(getSiteByKey(site).key, slug);
  if (!d) return { robots: { index: false, follow: true } };
  const { c, row } = d;
  return pageMetadata(site, `/colleges/${c.slug}`,
    `${c.name}, ${c.city}: Courses, Fees & Admission`,
    `${c.name} (${CATEGORY_NAMES[c.category]}), ${c.city}. ${row.top.length ? `Programmes: ${row.top.slice(0, 5).join(", ")}. ` : ""}Approximate fee, accepted exams, eligibility and official website link.`);
}

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const pathOf = (u: string) => { const p = u.replace(/^https?:\/\/[^/]+/, ""); return p.length > 1 ? p : ""; };
const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "");

function steps(cat: string, exams: string[]): string[] {
  const ex = exams.length ? exams.slice(0, 3).join(" / ") : "the entrance exam or merit route";
  if (cat === "ipu") return [
    "Check the programme and eligibility on the official IPU admission notice for this year.",
    `Register on the university admission portal and appear in ${ex} (as notified).`,
    "Fill college and branch choices in the university counselling.",
    "Accept the seat allotted, then complete document verification.",
    "Report to the college and pay the fee as per the allotment letter.",
  ];
  return [
    "Check programme, eligibility and last date on the official admission page.",
    `Apply online and submit a valid score (${ex}) or appear in the college test.`,
    "Attend counselling or interview if the college asks for it.",
    "Accept the offer, upload documents and pay the admission fee.",
  ];
}

export default async function CollegeDetail({ params }: Params) {
  const { site: siteKey, slug } = await params;
  const site = getSiteByKey(siteKey);
  const d = await getCollegeDetail(site.key, slug);
  if (!d) notFound();
  const { c, row: r, official, extra } = d;
  const [nearby, notices, courseIdx] = await Promise.all([getNearbyColleges(site.key, slug, 6), getNotices(site.key, 14), getCourseIndex(site.key)]);

  const sections: SectionLink[] = [
    { id: "facts", label: "Key facts" },
    { id: "exams", label: "Exams & eligibility" },
    { id: "programmes", label: "Programmes" },
    { id: "admission", label: "Admission steps" },
    { id: "source", label: "Official source" },
    ...(nearby.length ? [{ id: "nearby", label: "Colleges nearby" }] : []),
  ];

  const byDept = new Map<string, typeof c.programmeList>();
  for (const p of c.programmeList) byDept.set(p.dept, [...(byDept.get(p.dept) ?? []), p]);
  const depts = [...byDept.keys()];
  const showDur = c.programmeList.some((p) => p.duration);
  const showInt = c.programmeList.some((p) => p.intake);
  const web = official[0];
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, ${c.address}`)}`;
  const examNames = d.exams.map((e) => e.name);
  const location = [r.area, c.city, c.state && c.state !== c.city ? c.state : "", r.pin].filter(Boolean).join(", ");
  const hasUG = c.programmeList.some((p) => p.level === "UG");
  const hasPG = c.programmeList.some((p) => p.level === "PG");
  const eligibility = [
    ...(hasUG ? ["UG: Class 12 (or equivalent) with the subjects and minimum marks the programme needs."] : []),
    ...(hasPG ? ["PG: a relevant bachelor's degree with the minimum marks set by the college or university."] : []),
    ...d.exams.slice(0, 3).filter((e) => e.elig).map((e) => `${e.name}: ${e.elig}`),
  ];
  const myBases = new Set(c.programmeList.map((p) => baseOf(p.name).toLowerCase()));
  const simCourses = courseIdx.depts.flatMap((x) => x.courses).filter((x) => myBases.has(baseOf(x.name).toLowerCase()) && !x.name.includes("(")).slice(0, 8).map((x) => ({ label: x.short || x.name, href: `/courses/${x.slug}` }));
  const cityLinks = [
    { label: `More in ${c.city}`, href: `/colleges?city=${encodeURIComponent(c.city)}` },
    { label: CATEGORY_NAMES[c.category], href: `/colleges?group=${c.category === "ncr-private" ? "ncr" : c.category}` },
  ];

  const rail = (
    <CollegeRail
      site={site}
      notices={notices.map((n) => ({ id: n.id, title: n.title, date: n.date, url: n.url, source: n.source }))}
      cities={cityLinks}
      courses={simCourses}
      enquiryHeading={`Enquire about ${r.sn}`}
      source={`College Enquiry: ${c.slug}`}
    />
  );

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Colleges", path: "/colleges" }, { name: c.shortName, path: `/colleges/${c.slug}` }])} />
      <CollegeJsonLd site={site} college={{ slug: c.slug, name: c.name, shortName: c.shortName, city: c.city, state: c.state, address: c.address, website: c.website, about: c.about, established: c.established, phone: c.contact.phone, email: c.contact.email }} />
      <PageHero title={c.name} subtitle={c.affiliation ? `Affiliation: ${r.affG === "Not stated" ? c.affiliation : r.affG}` : undefined} crumbs={crumbs({ label: "Colleges", href: "/colleges" }, { label: c.shortName })}>
        <div className="chips">
          <span className="chip"><Icon n="pin" />{location || c.city}</span>
          <span className="chip">{CATEGORY_NAMES[c.category]}</span>
          <span className="chip">{c.ownership}</span>
          {c.programmeList.length > 0 && <span className="chip">{c.programmeList.length} programmes</span>}
        </div>
        <div className="acts">
          <button type="button" className="btn yel" data-enq={c.name}>Enquire Now</button>
          {web && <a href={web} target="_blank" rel="noopener noreferrer nofollow" className="btn out">Official website<span className="sr-only"> (opens in a new tab)</span></a>}
        </div>
      </PageHero>

      <section style={{ paddingTop: 20 }}>
        <div className="cx-wrap">
          <div className="cd has-rail">
            <CollegeSidebar r={r} sections={sections} official={web} />

            <div>
              <nav className="cd-nav" aria-label="Sections">{sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.label}</a>)}</nav>

              <section id="facts" className="cd-sec" aria-labelledby="h-facts">
                <h2 id="h-facts">Key facts</h2>
                <ul className="cd-facts">
                  <li><span>Affiliation</span><b>{c.affiliation || "Not stated"}</b></li>
                  {c.established && <li><span>Established</span><b>{c.established}</b></li>}
                  <li><span>Category</span><b>{CATEGORY_NAMES[c.category]}</b></li>
                  <li><span>Ownership</span><b>{c.ownership}</b></li>
                  <li><span>Location</span><b>{[c.address, c.state && !c.address.includes(c.state) ? c.state : ""].filter(Boolean).join(", ")}</b>{" "}<a href={mapUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--red)] underline">Map<span className="sr-only"> (opens in a new tab)</span></a></li>
                  <li>
                    <span>Approx. fee</span><b>{feeLabel(r)}</b>
                    {c.approxFee?.sourceUrl && /^https?:/i.test(c.approxFee.sourceUrl) && (<>{" "}<a href={c.approxFee.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-[var(--red)] underline">Source: official website<span className="sr-only"> (opens in a new tab)</span></a></>)}
                  </li>
                  {c.approvals.length > 0 && <li><span>Approvals</span><b>{c.approvals.join(", ")}</b></li>}
                </ul>
                {c.highlights.length > 0 && <ul className="cd-bl" style={{ marginTop: 12 }}>{c.highlights.slice(0, 5).map((h) => <li key={h}>{h}</li>)}</ul>}
                {!c.verified && <p className="note">Some details await verification against the official website. Confirm with the college.</p>}
              </section>

              <section id="exams" className="cd-sec" aria-labelledby="h-exams">
                <h2 id="h-exams">Accepted exams &amp; eligibility</h2>
                <ul className="cd-bl">
                  {d.exams.length > 0 && (
                    <li>
                      <b>{d.examsDerived ? "Usual entrance route (verify on the official site): " : "Accepted exams: "}</b>
                      {d.exams.map((e, i) => <span key={e.slug}>{i > 0 && ", "}<Link href={`/exams/${e.slug}`} className="font-semibold text-[var(--red)] underline">{e.name}</Link></span>)}
                    </li>
                  )}
                  {eligibility.map((t) => <li key={t}>{t}</li>)}
                  <li>Latest dates are on the <Link href="/notices" className="font-semibold text-[var(--red)] underline">notices page</Link>.</li>
                </ul>
              </section>

              <section id="programmes" className="cd-sec" aria-labelledby="h-programmes">
                <h2 id="h-programmes">Programmes{c.programmeList.length > 0 ? ` (${c.programmeList.length})` : ""}</h2>
                {c.programmeList.length === 0 ? (
                  <ul className="cd-bl"><li>Programme list is being verified. <button type="button" className="font-semibold text-[var(--red)] underline" data-enq={c.name}>Enquire</button> or check the official website.</li></ul>
                ) : depts.map((dep, i) => (
                  <details key={dep} className="cd-acc" open={i === 0 || depts.length === 1}>
                    <summary>{dep}<small>{byDept.get(dep)!.length}</small></summary>
                    <table className="cd-tb">
                      <thead><tr><th>Programme</th><th>Level</th>{showDur && <th>Duration</th>}{showInt && <th>Intake</th>}</tr></thead>
                      <tbody>
                        {byDept.get(dep)!.map((p) => (
                          <tr key={`${p.name}-${p.level}`}><td>{p.name}</td><td>{p.level}</td>{showDur && <td>{p.duration || "-"}</td>}{showInt && <td>{p.intake || "-"}</td>}</tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                ))}
                <ul className="cd-bl"><li>Programmes and intake change every year. Verify with the college.</li></ul>
              </section>

              <section id="admission" className="cd-sec" aria-labelledby="h-admission">
                <h2 id="h-admission">Admission steps</h2>
                <ol className="cd-steps">{steps(c.category, examNames).map((s) => <li key={s}>{s}</li>)}</ol>
                <div className="cd-btns">
                  <Link href="/registration" className="btn">Apply / Register Now</Link>
                  <button type="button" className="btn ghost" data-enq={c.name}>Ask a counsellor</button>
                </div>
              </section>

              <section id="source" className="cd-sec" aria-labelledby="h-source">
                <h2 id="h-source">Official source</h2>
                <div className="cd-src">
                  {official.length > 0 ? (
                    <>
                      <small>Details are taken from the college&apos;s official website only{extra.fetchedAt ? `, last fetched ${fmt(extra.fetchedAt)}` : ""}.</small>
                      <ul>{official.map((u) => <li key={u}><a className="u" href={u} target="_blank" rel="noopener noreferrer nofollow">{host(u)}{pathOf(u)}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul>
                      <a href={official[0]} target="_blank" rel="noopener noreferrer nofollow" className="btn">Visit official website<span className="sr-only"> (opens in a new tab)</span></a>
                    </>
                  ) : (
                    <ul><li>Official website link is not available yet. Please enquire and we will confirm details with the college.</li></ul>
                  )}
                </div>
                {official.length > 0 && (c.contact.phone || c.contact.email) && (
                  <ul className="cd-bl" style={{ marginTop: 12 }}>
                    <li><b>Contact (from official source)</b></li>
                    {c.contact.phone && <li><a href={telLink(c.contact.phone)} className="text-[var(--blue)] underline">{c.contact.phone}</a></li>}
                    {c.contact.email && <li><a href={`mailto:${c.contact.email}`} className="text-[var(--blue)] underline [overflow-wrap:anywhere]">{c.contact.email}</a></li>}
                  </ul>
                )}
              </section>

              {nearby.length > 0 && (
                <section id="nearby" className="cd-sec" aria-labelledby="h-nearby">
                  <h2 id="h-nearby">Related colleges nearby</h2>
                  <ul className="cx-list" style={{ marginTop: 0 }}>{nearby.map((n) => <li key={n.s}><CollegeRow r={n} exams={d.exams} showExams={false} /></li>)}</ul>
                  <p style={{ marginTop: 10 }}><Link href={`/colleges?city=${encodeURIComponent(c.city)}`} className="font-semibold text-[var(--red)] underline">See all colleges in {c.city}</Link></p>
                </section>
              )}
            </div>

            <div className="cx-rail-in">{rail}</div>
          </div>
        </div>
      </section>
    </>
  );
}
