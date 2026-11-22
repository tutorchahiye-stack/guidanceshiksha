import "@/styles/colleges.css";
import "@/styles/pages.css";
import EnquiryForm from "./EnquiryForm";
import { Icon } from "@/components/ui/Icon";
import { telLink, waLink } from "./meta";
import type { SiteConfig } from "@/sites/types";

/** Right sidebar for notice pages: short enquiry form (city mandatory) + help card. Server component. */
export default function NoticeAside({ site, source = "Notices Page" }: { site: SiteConfig; source?: string }) {
  const wa = site.contact.whatsapp;
  const phone = site.contact.phones[0];
  return (
    <>
      <EnquiryForm variant="short" compact courses={site.enquiryCourses} heading="Get admission help" source={source} submitLabel="Get free counselling" />
      <section className="cw cw-help" aria-labelledby="na-help">
        <h3 id="na-help">Need help?</h3>
        <p>Not sure how a notice affects you? Talk to a counsellor for free.</p>
        {wa && <a className="btn yel" href={waLink(wa, "Hello, I need help with an admission notice.")} target="_blank" rel="noopener noreferrer"><Icon n="chat" />WhatsApp us<span className="sr-only"> (opens in a new tab)</span></a>}
        {phone && <a className="btn out" href={telLink(phone)}><Icon n="phone" />Call {phone}</a>}
      </section>
    </>
  );
}
