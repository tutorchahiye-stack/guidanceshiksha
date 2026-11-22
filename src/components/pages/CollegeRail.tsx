import Link from "next/link";
import "@/styles/colleges.css";
import EnquiryForm from "./EnquiryForm";
import { Icon } from "@/components/ui/Icon";
import { fmtDate, telLink, waLink } from "./meta";
import type { SiteConfig } from "@/sites/types";
import { getPosts } from "@/server/content/site-content";

export type RailNotice = { id: string; title: string; date: string; url: string; source: string };
export type RailLink = { label: string; href: string };

/** Right-hand widgets of the colleges / course pages: short enquiry form, latest notices (official vs Guidance), popular links, help card. Server component. */
export default async function CollegeRail({ site, cities = [], courses = [], enquiryHeading = "Get free counselling", source }: {
  site: SiteConfig; notices?: RailNotice[]; cities?: RailLink[]; courses?: RailLink[]; enquiryHeading?: string; source?: string;
}) {
  const posts = await getPosts(site.key).then((l) => [...l.filter((x) => x.type === "blog"), ...l.filter((x) => x.type !== "blog")].slice(0, 3)).catch(() => []);
  const wa = site.contact.whatsapp;
  const phone = site.contact.phones[0];
  return (
    <>
      <div id="enquire" className="scroll-mt-24">
        <EnquiryForm compact courses={site.enquiryCourses} heading={enquiryHeading} source={source ?? "Colleges Page"} />
      </div>
      {(cities.length > 0 || courses.length > 0) && (
        <section className="cw" aria-labelledby="rail-pop">
          <h3 id="rail-pop">Popular searches</h3>
          {cities.length > 0 && (<><p className="cw-t">Cities</p><ul className="cw-links">{cities.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul></>)}
          {courses.length > 0 && (<><p className="cw-t">Courses</p><ul className="cw-links">{courses.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul></>)}
        </section>
      )}
      {posts.length > 0 && (
        <section className="cw" aria-labelledby="rail-blog">
          <h3 id="rail-blog">Latest from the blog</h3>
          <ul className="cw-n">
            {posts.slice(0, 3).map((p) => (
              <li key={p.slug}><span><Link href={`/${p.type}/${p.slug}`}>{p.title}</Link><small style={{ display: "block", color: "var(--muted)", fontSize: 12 }}>{fmtDate(p.date)}</small></span></li>
            ))}
          </ul>
          <p style={{ marginTop: 10 }}><Link href="/blog" className="font-semibold text-[var(--red)] underline">All articles</Link></p>
        </section>
      )}
      <section className="cw cw-help" aria-labelledby="rail-help">
        <h3 id="rail-help">Need help choosing?</h3>
        <p>Talk to a counsellor for free: shortlist by course, fee and exam score.</p>
        {wa && <a className="btn yel" href={waLink(wa, "Hello, I need help choosing a college.")} target="_blank" rel="noopener noreferrer"><Icon n="chat" />Chat on WhatsApp<span className="sr-only"> (opens in a new tab)</span></a>}
        {phone && <a className="btn out" href={telLink(phone)}><Icon n="phone" />Call {phone}</a>}
      </section>
    </>
  );
}
