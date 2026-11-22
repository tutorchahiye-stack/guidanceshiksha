import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { deptSlug, baseName, type Department } from "@/data/colleges";
import { getAllColleges, getDepartments } from "@/server/content/directory";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";
import { loadLanding } from "@/lib/seo/landing";
import { ADMISSION_YEAR, plural } from "@/data/seo-landing";
import LinkGrid from "@/components/pages/landing/LinkGrid";
import { DeptImage } from "@/components/ui/DeptImage";
import PopularLinks from "@/components/pages/landing/PopularLinks";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/courses",
    "Courses by Department: Engineering, Management, Law, Medical and More",
    "Department-wise list of courses available in IPU-affiliated, Delhi-NCR private and deemed universities, with links to find colleges.",
  );

const q = (dept: Department, course?: string) =>
  `/colleges?dept=${deptSlug(dept)}${course ? `&course=${encodeURIComponent(course)}` : ""}`;

export default async function CoursesPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const [COLLEGES, DEPT_INFO] = await Promise.all([getAllColleges(), getDepartments()]);

  // courses present in the college data, per department (counts of colleges)
  const found = new Map<Department, Map<string, Set<string>>>();
  for (const c of COLLEGES) {
    for (const p of c.programmeList) {
      const m = found.get(p.dept) ?? new Map<string, Set<string>>();
      const b = baseName(p.name);
      m.set(b, (m.get(b) ?? new Set()).add(c.slug));
      found.set(p.dept, m);
    }
  }

  let landing: Awaited<ReturnType<typeof loadLanding>> | null = null;
  if (site.key === "guidance") {
    try { landing = await loadLanding(); } catch { landing = null; }
  }

  const infos = DEPT_INFO.filter((d) => {
    if (site.key === "jee") return d.dept === "Engineering & Technology";
    return true;
  });
  const cards = infos.map((d) => {
    const data = found.get(d.dept) ?? new Map<string, Set<string>>();
    const curated = d.courses.filter((c) => site.key !== "cuet" || c.level === "UG");
    const have = new Set<string>();
    const rows = curated.map((c) => {
      const b = baseName(c.name);
      have.add(b.toLowerCase());
      return { name: c.name, level: c.level, key: b, n: data.get(b)?.size ?? 0 };
    });
    const extra = [...data.entries()]
      .filter(([b]) => !have.has(b.toLowerCase()))
      .sort((a, b) => b[1].size - a[1].size)
      .slice(0, 6)
      .map(([b, s]) => ({ name: b, level: "", key: b, n: s.size }));
    const total = new Set([...data.values()].flatMap((s) => [...s])).size;
    return { ...d, rows: [...rows, ...extra], total };
  });

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Courses", path: "/courses" }])} />
      <PageHero
        title="Courses by Department"
        subtitle={site.key === "jee" ? "B.Tech and engineering programmes" : site.key === "cuet" ? "Undergraduate programmes" : "Pick a department to see its courses, then find colleges offering them."}
        crumbs={crumbs({ label: "Courses" })}
      />
      <section>
        <div className="wrap">
          <nav aria-label="Departments" className="mb-6">
            <ul className="flex flex-wrap gap-2">
              {cards.map((d) => (
                <li key={d.dept}><a href={`#${deptSlug(d.dept)}`} className="chip">{d.dept}</a></li>
              ))}
            </ul>
          </nav>

          {landing && landing.courses.length > 0 && (
            <div className="mb-8">
              <LinkGrid
                id="popular-courses"
                title={`Popular courses in Delhi-NCR ${ADMISSION_YEAR}`}
                items={landing.courses.map((c) => ({ label: c.def.name, href: `/colleges/course/${c.def.slug}`, sub: `${c.def.duration} · ${plural(c.colleges.length, "college")}` }))}
              />
            </div>
          )}

          <div className="grid gap-5">
            {cards.map((d) => (
              <article key={d.dept} id={deptSlug(d.dept)} className="card scroll-mt-24 min-w-0" aria-labelledby={`h-${deptSlug(d.dept)}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <DeptImage dept={d.dept} name={d.dept} className="dpt-th" sizes="(max-width:600px) 100vw, 180px" />
                  <div className="min-w-0 flex-1 basis-72">
                    <h2 id={`h-${deptSlug(d.dept)}`} className="text-[22px]">{d.dept}</h2>
                    <p className="mt-1 text-[var(--muted)]">{d.blurb}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={q(d.dept)} className="btn">Find colleges<span className="sr-only"> for {d.dept}</span></Link>
                    <button type="button" className="btn ghost" data-enq={d.dept}>Enquire<span className="sr-only"> about {d.dept}</span></button>
                  </div>
                </div>

                <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-2" aria-label={`${d.dept} courses`}>
                  {d.rows.map((r) => (
                    <li key={r.name} className="min-w-0">
                      <Link href={q(d.dept, r.key)} className="pc !gap-2 !py-2">
                        <span className="min-w-0">
                          <b className="!text-[14.5px] [overflow-wrap:anywhere]">{r.name}</b>
                          <span>{[r.level, r.n > 0 ? `${r.n} ${r.n === 1 ? "college" : "colleges"}` : "Find colleges"].filter(Boolean).join(" · ")}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>

                <p className="mt-4 text-[15px]"><span className="font-semibold text-[var(--navy)]">Typical eligibility: </span><span className="text-[var(--muted)]">{d.eligibility}</span></p>
                {d.exams.length > 0 && (
                  <p className="mt-1 text-[15px]">
                    <span className="font-semibold text-[var(--navy)]">Entrance exams: </span>
                    {d.exams.map((e, i) => (
                      <span key={e.slug}>{i > 0 && ", "}<Link href={`/exams/${e.slug}`} className="font-semibold text-[var(--red)] underline">{e.label}</Link></span>
                    ))}
                  </p>
                )}
                {d.total > 0 && <p className="mt-1 text-[14px] text-[var(--muted)]">{d.total} {d.total === 1 ? "college" : "colleges"} in our directory offer programmes in this department.</p>}
              </article>
            ))}
          </div>
          <p className="note mt-6">Course lists are indicative. Eligibility, seats and fees change every year, so please confirm requirements with the college and the official notification.</p>
        </div>
      </section>
      <PopularLinks siteKey={site.key} />
    </>
  );
}
