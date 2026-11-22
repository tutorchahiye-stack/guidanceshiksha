import "@/styles/colleges.css";
import EnquiryForm from "./EnquiryForm";
import { Icon } from "@/components/ui/Icon";
import { telLink, waLink } from "./meta";
import { CATEGORY_NAMES, type CIRow } from "@/lib/college-index";
import type { SiteConfig } from "@/sites/types";

/** Sticky, compact right column of the college detail page: short enquiry form, CTAs, WhatsApp, official site, quick facts. */
export default function CollegeAside({ site, r, official, source }: { site: SiteConfig; r: CIRow; official?: string; source: string }) {
  const wa = site.contact.whatsapp;
  const phone = site.contact.phones[0];
  return (
    <aside className="cd-aside" aria-label={`${r.sn} enquiry and quick facts`}>
      <div id="enquire">
        <EnquiryForm variant="short" compact courses={site.enquiryCourses} heading={`Enquire about ${r.sn}`} source={source} submitLabel="Get free counselling" />
      </div>
      <div className="cd-cta">
        <button type="button" className="btn ghost" data-enq={r.n}>Download brochure</button>
        <button type="button" className="btn ghost" data-enq={r.n}>Check fees</button>
        {wa && <a className="btn wa" href={waLink(wa, `Hello, I need details about ${r.n}.`)} target="_blank" rel="noopener noreferrer"><Icon n="chat" />WhatsApp<span className="sr-only"> (opens in a new tab)</span></a>}
        {official ? <a className="btn out2" href={official} target="_blank" rel="noopener noreferrer nofollow"><Icon n="arrow" />Official website<span className="sr-only"> (opens in a new tab)</span></a>
          : phone ? <a className="btn out2" href={telLink(phone)}><Icon n="phone" />Call us</a> : null}
      </div>
      <div className="cw">
        <h3>Quick facts</h3>
        <table className="kf">
          <tbody>
            <tr><td>Category</td><td>{CATEGORY_NAMES[r.cat]}</td></tr>
            <tr><td>Ownership</td><td>{r.own}</td></tr>
            <tr><td>City</td><td>{r.city}</td></tr>
            {r.est && <tr><td>Established</td><td>{r.est}</td></tr>}
            <tr><td>Programmes</td><td>{r.p.length}</td></tr>
            <tr><td>Approx. fee</td><td>{r.fee ?? "On request"}</td></tr>
          </tbody>
        </table>
      </div>
    </aside>
  );
}
