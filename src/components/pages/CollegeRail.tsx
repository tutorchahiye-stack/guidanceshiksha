import Link from "next/link";
import "@/styles/colleges.css";
import EnquiryForm from "./EnquiryForm";
import { Icon } from "@/components/ui/Icon";
import { fmtDate, telLink, waLink } from "./meta";
import type { SiteConfig } from "@/sites/types";

export type RailNotice = { id: string; title: string; date: string; url: string; source: string };
export type RailLink = { label: string; href: string };

const OFFICIAL = new Set(["IPU", "NTA"]);
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "2-digit", timeZone: "UTC" });
const mon = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });

function Notices({ title, items }: { title: string; items: RailNotice[] }) {
  if (!items.length) return null;
  return (
    <>
      <p className="cw-t">{title}</p>
      <ul className="cw-n">
        {items.map((n) => {
          const ext = /^https?:\/\//i.test(n.url);
          return (
            <li key={n.id}>
              <time dateTime={n.date}><b>{day(n.date)}</b>{mon(n.date)}</time>
              {ext ? <a href={n.url} target="_blank" rel="noopener noreferrer nofollow">{n.title}<span className="sr-only"> ({fmtDate(n.date)}, opens in a new tab)</span></a> : <Link href={n.url}>{n.title}</Link>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Right-hand widgets of the colleges / course pages: short enquiry form, latest notices (official vs Guidance), popular links, help card. Server component. */
export default function CollegeRail({ site, notices, cities = [], courses = [], enquiryHeading = "Get free counselling", source }: {
  site: SiteConfig; notices: RailNotice[]; cities?: RailLink[]; courses?: RailLink[]; enquiryHeading?: string; source?: string;
}) {
  const official = notices.filter((n) => OFFICIAL.has(n.source)).slice(0, 3);
  const own = notices.filter((n) => !OFFICIAL.has(n.source)).slice(0, 3);
  const wa = site.contact.whatsapp;
  const phone = site.contact.phones[0];
  return (
    <>
      <div id="enquire" className="scroll-mt-24">
        <EnquiryForm compact courses={site.enquiryCourses} heading={enquiryHeading} source={source ?? "Colleges Page"} />
      </div>
      {(official.length > 0 || own.length > 0) && (
        <section className="cw" aria-labelledby="rail-notices">
          <h3 id="rail-notices">Latest notices</h3>
          <Notices title={site.key === "guidance" ? "IPU notices" : "Official notices"} items={official} />
          <Notices title={`${site.shortName} updates`} items={own} />
          <p style={{ marginTop: 10 }}><Link href="/notices" className="font-semibold text-[var(--red)] underline">All notices</Link></p>
        </section>
      )}
      {(cities.length > 0 || courses.length > 0) && (
        <section className="cw" aria-labelledby="rail-pop">
          <h3 id="rail-pop">Popular searches</h3>
          {cities.length > 0 && (<><p className="cw-t">Cities</p><ul className="cw-links">{cities.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul></>)}
          {courses.length > 0 && (<><p className="cw-t">Courses</p><ul className="cw-links">{courses.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul></>)}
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
