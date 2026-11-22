import Link from "next/link";
import { notFound } from "next/navigation";
import { CollegeJsonLd } from "@/components/seo/StructuredData";
import PageHero from "@/components/layout/PageHero";
import { Icon } from "@/components/ui/Icon";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { COLLEGES, DEPARTMENTS, CATEGORY_LABEL, GROUP_KEY, type College, type Department } from "@/data/colleges";
import { getCollege, getRelatedColleges } from "@/server/content/directory";
import CollegeSidebar, { type SectionLink } from "@/components/pages/CollegeSidebar";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, telLink } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; slug: string }> };

export function generateStaticParams() {
  return COLLEGES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const c = await getCollege(slug);
  if (!c) return {};
  const progs = Array.from(new Set(c.programmeList.map((p) => p.name.replace(/\s*\(.*$/, "")))).slice(0, 5).join(", ");
  return pageMetadata((await params).site, 
    `/colleges/${c.slug}`,
    `${c.name}, ${c.city}: Courses, Fees & Admission`,
    `${c.name} (${CATEGORY_LABEL[c.category]}), ${c.city}. ${progs ? `Programmes: ${progs}. ` : ""}Approximate fee, eligibility, admission guidance and contact details.`,
  );
}

const host = (u: string) => {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
};
const isUrl = (u: string) => /^https?:\/\//i.test(u);

function admission(c: College): { exams: { label: string; href: string }[]; text: string[] } {
  const exams: { label: string; href: string }[] = [];
  const text: string[] = [];
  const names = c.programmeNames.join(" ").toLowerCase();
  if (c.category === "ipu") {
    text.push("Admission to the university's affiliated programmes is made through the Guru Gobind Singh Indraprastha University (GGSIPU) counselling process. Always check the university's admission brochure and notices for the current year's procedure, eligibility and seat matrix.");
    if (/tech|engineering/.test(names)) { text.push("B.Tech: normally based on a valid JEE Main score (verify on the official site)."); exams.push({ label: "JEE Main", href: "/exams/jee-main" }); }
    if (/bba|bca|journalism|b\.?ed|b\.?com/.test(names)) { text.push("BBA, BCA, BJMC and several other UG programmes: normally through the IPU CET (verify on the official site)."); exams.push({ label: "IPU CET", href: "/exams/ipu-cet" }); }
    if (/mba/.test(names)) { text.push("MBA: valid CAT / MAT / CMAT score as accepted by the university (verify on the official site)."); exams.push({ label: "CAT", href: "/exams/cat" }, { label: "MAT / CMAT", href: "/exams/mat-cmat" }); }
    if (/ll\.?b/.test(names)) { text.push("Law: through the IPU CET (Law) or as notified by the university (verify on the official site)."); exams.push({ label: "IPU CET", href: "/exams/ipu-cet" }); }
  } else if (c.category === "deemed") {
    text.push("Deemed universities set their own admission process. Many use their own entrance test and/or national scores such as JEE Main, NEET-UG or CUET-UG, depending on the programme. Check the official admission page for the current year.");
    exams.push({ label: "JEE Main", href: "/exams/jee-main" }, { label: "CUET-UG", href: "/exams/cuet-ug" });
  } else {
    text.push("Private universities and colleges in Delhi-NCR run their own admission process. Many accept national scores (JEE Main, CUET-UG, CAT/MAT/CMAT, CLAT) or hold their own entrance tests and interviews, depending on the programme. Check the official admission page for the current year.");
    exams.push({ label: "JEE Main", href: "/exams/jee-main" }, { label: "CUET-UG", href: "/exams/cuet-ug" });
  }
  const seen = new Set<string>();
  return { text, exams: exams.filter((e) => (seen.has(e.href) ? false : (seen.add(e.href), true))) };
}

export default async function CollegeDetail({ params }: Params) {
  const { slug } = await params;
  const c = await getCollege(slug);
  if (!c) notFound();
  const site = getSiteByKey((await params).site);
  const related = await getRelatedColleges(c, 4);
  const adm = admission(c);

  const sections: SectionLink[] = [
    { id: "overview", label: "Overview" },
    { id: "programmes", label: "Programmes" },
    { id: "fees", label: "Fees" },
    { id: "admission", label: "Eligibility & Admission" },
    { id: "contact", label: "Location & Contact" },
    { id: "source", label: "Source" },
  ];

  const byDept = new Map<Department, College["programmeList"]>();
  for (const p of c.programmeList) byDept.set(p.dept, [...(byDept.get(p.dept) ?? []), p]);
  const depts = [...byDept.keys()].sort((a, b) => DEPARTMENTS.indexOf(a) - DEPARTMENTS.indexOf(b));
  const showDur = c.programmeList.some((p) => p.duration);
  const showInt = c.programmeList.some((p) => p.intake);

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, ${c.address}`)}`;
  const placement = c.sources.find((s) => /placement/i.test(s));

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Colleges", path: "/colleges" }, { name: c.shortName, path: `/colleges/${c.slug}` }])} />
      <CollegeJsonLd site={site} college={{ slug: c.slug, name: c.name, shortName: c.shortName, city: c.city, state: c.state, address: c.address, website: c.website, about: c.about, established: c.established, phone: c.contact.phone, email: c.contact.email }} />
      <PageHero title={c.name} subtitle={c.affiliation || `${CATEGORY_LABEL[c.category]} · ${c.city}`} crumbs={crumbs({ label: "Colleges", href: "/colleges" }, { label: c.shortName })}>
        <div className="chips">
          <span className="chip"><Icon n="pin" />{c.city}{c.state && c.state !== c.city ? `, ${c.state}` : ""}</span>
          <span className="chip">{CATEGORY_LABEL[c.category]}</span>
          <span className="chip">{c.ownership}</span>
          {c.programmeList.length > 0 && <span className="chip">{c.programmeList.length} programmes</span>}
        </div>
        <div className="acts">
          <Link href="/registration" className="btn yel">Apply / Register Now</Link>
          <button type="button" className="btn out" data-enq={c.name}>Enquire Now</button>
        </div>
      </PageHero>

      <section>
        <div className="wrap grid items-start gap-6 min-[1100px]:grid-cols-[340px_minmax(0,1fr)]">
          <CollegeSidebar c={c} sections={sections} />

          <div className="cnt2 order-1 min-w-0 min-[1100px]:order-2">
            {/* mobile section nav */}
            <nav aria-label="Sections" className="-mx-1 mb-4 overflow-x-auto min-[1100px]:hidden">
              <ul className="flex gap-2 px-1 pb-1">
                {sections.map((s) => (
                  <li key={s.id} className="flex-none"><a href={`#${s.id}`} className="chip !whitespace-nowrap">{s.label}</a></li>
                ))}
              </ul>
            </nav>

            <section id="overview" className="scroll-mt-24" aria-labelledby="h-overview">
              <h2 id="h-overview">Overview</h2>
              {c.about && <p>{c.about}</p>}
              <div className="tbw">
                <table className="tbl !min-w-0">
                  <tbody>
                    {c.affiliation && <tr><td>Affiliation</td><td>{c.affiliation}</td></tr>}
                    {c.approvals.length > 0 && <tr><td>Approvals / recognition</td><td>{c.approvals.join(", ")}</td></tr>}
                    {c.established && <tr><td>Established</td><td>{c.established}</td></tr>}
                    <tr><td>Category</td><td>{CATEGORY_LABEL[c.category]}</td></tr>
                    <tr><td>Ownership</td><td>{c.ownership}</td></tr>
                    <tr>
                      <td>Location</td>
                      <td>{c.address}{c.state && !c.address.includes(c.state) ? `, ${c.state}` : ""} <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--red)] underline">View on map<span className="sr-only"> (opens in a new tab)</span></a></td>
                    </tr>
                    {c.website && <tr><td>Official website</td><td><a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--blue)] underline [overflow-wrap:anywhere]">{host(c.website)}<span className="sr-only"> (opens in a new tab)</span></a></td></tr>}
                  </tbody>
                </table>
              </div>
              {c.highlights.length > 0 && (
                <>
                  <h3>Highlights</h3>
                  <ul className="bl">{c.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
                </>
              )}
              {!c.verified && <p className="note">Some details on this page are awaiting verification against the official website. Please confirm with the college before relying on them.</p>}
            </section>

            <section id="programmes" className="scroll-mt-24" aria-labelledby="h-programmes">
              <h2 id="h-programmes">Programmes{c.programmeList.length > 0 ? ` (${c.programmeList.length})` : ""}</h2>
              {c.programmeList.length === 0 ? (
                <p>The programme list is being verified. Please <button type="button" className="font-semibold text-[var(--red)] underline" data-enq={c.name}>enquire</button> or check the official website.</p>
              ) : (
                depts.map((d) => (
                  <div key={d}>
                    <h3>{d}</h3>
                    <div className="tbw">
                      <table className="tbl rt">
                        <thead><tr><th>Programme</th><th>Level</th>{showDur && <th>Duration</th>}{showInt && <th>Intake</th>}</tr></thead>
                        <tbody>
                          {byDept.get(d)!.map((p) => (
                            <tr key={`${p.name}-${p.level}`}>
                              <td data-label="Programme">{p.name}</td>
                              <td data-label="Level">{p.level}</td>
                              {showDur && <td data-label="Duration">{p.duration || "—"}</td>}
                              {showInt && <td data-label="Intake">{p.intake || "—"}</td>}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
              <p className="text-[14px]">Programme availability and intake change every year. Please verify with the college.</p>
            </section>

            <section id="fees" className="scroll-mt-24" aria-labelledby="h-fees">
              <h2 id="h-fees">Approximate fee</h2>
              {c.approxFee ? (
                <>
                  <p className="!text-[var(--navy)] text-[18px] font-semibold">{c.approxFee.text}</p>
                  {c.approxFee.sourceUrl && isUrl(c.approxFee.sourceUrl) && (
                    <p>Source: <a href={c.approxFee.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--blue)] underline">{host(c.approxFee.sourceUrl)}<span className="sr-only"> (opens in a new tab)</span></a></p>
                  )}
                </>
              ) : (
                <p className="!text-[var(--navy)] font-semibold">Fee on request</p>
              )}
              <p className="note">Fees are indicative, differ by programme and year, and exclude hostel, exam and other charges. Confirm the current fee structure with the college.</p>
            </section>

            <section id="admission" className="scroll-mt-24" aria-labelledby="h-admission">
              <h2 id="h-admission">Eligibility &amp; admission</h2>
              {adm.text.map((t) => <p key={t}>{t}</p>)}
              <p>Basic eligibility: for undergraduate programmes, a pass in Class 12 (or equivalent) with the subjects and minimum marks required for the programme; for postgraduate programmes, a relevant bachelor&apos;s degree. Exact criteria are set by the college or university and the regulator.</p>
              {adm.exams.length > 0 && (
                <p>
                  Related exams:{" "}
                  {adm.exams.map((e, i) => (
                    <span key={e.href}>{i > 0 && ", "}<Link href={e.href} className="font-semibold text-[var(--red)] underline">{e.label}</Link></span>
                  ))}
                  . Latest dates are on the <Link href="/notices" className="font-semibold text-[var(--red)] underline">notices page</Link>.
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/registration" className="btn">Apply / Register Now</Link>
                <button type="button" className="btn ghost" data-enq={c.name}>Ask a counsellor</button>
              </div>
            </section>

            <section id="contact" className="scroll-mt-24" aria-labelledby="h-contact">
              <h2 id="h-contact">Location &amp; contact</h2>
              <div className="tbw">
                <table className="tbl !min-w-0">
                  <tbody>
                    <tr><td>Address</td><td>{c.address}{c.state && !c.address.includes(c.state) ? `, ${c.state}` : ""}</td></tr>
                    {c.contact.phone && <tr><td>Phone</td><td><a href={telLink(c.contact.phone)} className="text-[var(--blue)] underline">{c.contact.phone}</a></td></tr>}
                    {c.contact.email && <tr><td>Email</td><td><a href={`mailto:${c.contact.email}`} className="text-[var(--blue)] underline [overflow-wrap:anywhere]">{c.contact.email}</a></td></tr>}
                    {c.website && <tr><td>Website</td><td><a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--blue)] underline [overflow-wrap:anywhere]">{c.website}</a></td></tr>}
                  </tbody>
                </table>
              </div>
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="btn ghost"><Icon n="pin" />Open in Google Maps<span className="sr-only"> (opens in a new tab)</span></a>
            </section>

            <section id="source" className="scroll-mt-24" aria-labelledby="h-source">
              <h2 id="h-source">Source</h2>
              <p>Information collected from the official website of the college. Please verify with the college before making any decision.</p>
              {c.sources.length > 0 && (
                <ul className="bl">
                  {c.sources.map((s) => (
                    <li key={s} className="[overflow-wrap:anywhere]">
                      {isUrl(s) ? <a href={s} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--blue)] underline">{s}</a> : s}
                    </li>
                  ))}
                </ul>
              )}
              {placement && isUrl(placement) && (
                <p><a href={placement} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-[var(--red)] underline">View placement record on the college website<span className="sr-only"> (opens in a new tab)</span></a></p>
              )}
            </section>

            {related.length > 0 && (
              <section aria-labelledby="h-related">
                <h2 id="h-related">More {CATEGORY_LABEL[c.category]} colleges in {c.city}</h2>
                <div className="pcards">
                  {related.map((r) => (
                    <Link key={r.slug} href={`/colleges/${r.slug}`} className="pc"><span><b>{r.name}</b><span>{r.programmeList.length > 0 ? `${r.programmeList.length} programmes` : r.city}</span></span></Link>
                  ))}
                </div>
                <p className="mt-3"><Link href={`/colleges?group=${GROUP_KEY[c.category]}&city=${encodeURIComponent(c.city)}`} className="font-semibold text-[var(--red)] underline">See all in {c.city}</Link></p>
              </section>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
