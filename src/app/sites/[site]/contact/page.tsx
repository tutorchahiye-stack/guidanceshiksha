import type { SiteParams } from "@/lib/site";
import PageHero from "@/components/layout/PageHero";
import { getLiveSiteByKey } from "@/lib/content";
import { loadEnquiryOptions, loadHeadOffice } from "@/components/home/data";
import EnquiryForm from "@/components/pages/EnquiryForm";
import "@/styles/colleges.css";
import "@/styles/pages.css";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl, telLink, waLink } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 86400s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 86400;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/contact", "Contact Us", "Visit, call, WhatsApp or email us for admission guidance and counselling.");

export default async function ContactPage({ params }: SiteParams) {
  const site = await getLiveSiteByKey((await params).site);
  const [o, options] = await Promise.all([loadHeadOffice(), loadEnquiryOptions(site.key)]); // one head office for all three sites
  const c = { ...site.contact, phones: o.phones, emails: o.emails, whatsapp: o.whatsapp, hours: o.hours, offices: [{ label: o.label, address: o.address }] };
  const courses = site.enquiryCourses;
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(o.address)}&output=embed`;
  const mapUrl = o.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`;
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Contact", path: "/contact" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          url: siteUrl(site, "/contact"),
          name: `Contact ${site.name}`,
          mainEntity: { "@type": "Organization", name: site.name, telephone: c.phones[0], email: c.emails[0], address: c.offices.map((o) => ({ "@type": "PostalAddress", streetAddress: o.address, addressCountry: "IN" })) },
        }}
      />
      <PageHero title="Contact Us" subtitle="We are happy to help with your questions." crumbs={crumbs({ label: "Contact" })} />
      <div className="pw">
        <div className="ct">
          <div className="ct-cards">
            {c.phones.length > 0 && (
              <section className="ct-c" aria-labelledby="ph">
                <h2 id="ph">Call us</h2>
                <ul>{c.phones.map((p) => <li key={p}><a href={telLink(p)}>{p}</a></li>)}</ul>
              </section>
            )}
            {c.emails.length > 0 && (
              <section className="ct-c" aria-labelledby="em">
                <h2 id="em">Email us</h2>
                <ul>{c.emails.map((e) => <li key={e}><a href={`mailto:${e}`}>{e}</a></li>)}</ul>
              </section>
            )}
            {c.offices.map((of) => (
              <section key={of.address} className="ct-c" aria-labelledby="ad">
                <h2 id="ad">{of.label || "Visit us"}</h2>
                <address>{of.address}</address>
                <a className="ct-l" href={mapUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps<span className="sr-only"> (opens in a new tab)</span></a>
              </section>
            ))}
            <section className="ct-c" aria-labelledby="hr">
              <h2 id="hr">Office hours</h2>
              <p>{c.hours}</p>
              {c.whatsapp && <a className="btn ct-wa" href={waLink(c.whatsapp, `Hello ${site.name}, I would like some guidance.`)} target="_blank" rel="noopener noreferrer">Chat on WhatsApp<span className="sr-only"> (opens in a new tab)</span></a>}
            </section>
          </div>
          <div className="ct-form">
            <EnquiryForm compact courses={courses} courseGroups={options.courseGroups} cities={options.cities} heading="Send us an enquiry" />
          </div>
        </div>
        <div className="ct-map">
          <iframe src={embed} title={`Map: ${o.label}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </div>
      </div>
    </>
  );
}
