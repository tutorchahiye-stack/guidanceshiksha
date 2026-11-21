import Link from "next/link";
import EnquiryForm from "./EnquiryForm";
import { Icon } from "@/components/ui/Icon";
import { CATEGORY_LABEL, type College } from "@/data/colleges";
import { telLink } from "./meta";

export type SectionLink = { id: string; label: string };

/** Sticky left sidebar of the college detail page (old BMGI look: section nav, quick facts, enquiry box, CTA). */
export default function CollegeSidebar({ c, sections }: { c: College; sections: SectionLink[] }) {
  const progCount = c.programmeList.length;
  return (
    <aside className="side order-2 min-[1100px]:order-1" aria-label={`${c.shortName} quick links and enquiry`}>
      <nav className="card hidden min-[1100px]:block" aria-label="Sections">
        <h3>On this page</h3>
        <ul className="bl">
          {sections.map((s) => (
            <li key={s.id}><a href={`#${s.id}`}>{s.label}</a></li>
          ))}
        </ul>
      </nav>

      <div className="card">
        <h3>Quick facts</h3>
        <table className="kf">
          <tbody>
            <tr><td>Category</td><td>{CATEGORY_LABEL[c.category]}</td></tr>
            <tr><td>Ownership</td><td>{c.ownership}</td></tr>
            <tr><td>City</td><td>{c.city}{c.state && c.state !== c.city ? `, ${c.state}` : ""}</td></tr>
            {c.established && <tr><td>Established</td><td>{c.established}</td></tr>}
            {progCount > 0 && <tr><td>Programmes</td><td>{progCount}</td></tr>}
            <tr><td>Approx. fee</td><td>{c.approxFee ? c.approxFee.text : "On request"}</td></tr>
          </tbody>
        </table>
      </div>

      <div id="enquire" className="scroll-mt-24">
        <EnquiryForm compact courses={c.programmeNames} heading={`Enquire about ${c.shortName}`} />
      </div>

      <div className="card hp">
        <h3>Apply / Register Now</h3>
        <p className="text-[14.5px] text-[#dbe5fb]">Register with us for free admission guidance for this college.</p>
        <Link href="/registration" className="btn yel mt-3 w-full">Apply / Register Now</Link>
        {c.contact.phone && (
          <a href={telLink(c.contact.phone)}><Icon n="phone" />Call the college: {c.contact.phone}</a>
        )}
      </div>
    </aside>
  );
}
