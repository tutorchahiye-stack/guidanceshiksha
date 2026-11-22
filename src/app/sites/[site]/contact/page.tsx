import type { SiteParams } from "@/lib/site";
import PageHero from "@/components/layout/PageHero";
import { getLiveSiteByKey } from "@/lib/content";
import { loadEnquiryOptions, loadHeadOffice } from "@/components/home/data";
import EnquiryForm from "@/components/pages/EnquiryForm";
import "@/styles/home.css";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, siteUrl, telLink, ui, waLink } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 86400s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 86400;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/contact", "Contact Us", "Visit, call, WhatsApp or email us for admission guidance and counselling.");

export default async function ContactPage({ params }: SiteParams) {
  const site = await getLiveSiteByKey((await params).site);
  const [o, options] = await Promise.all([loadHeadOffice(), loadEnquiryOptions(site.key)]); // one head office for all three sites
  const c = { ...site.contact, phones: o.phones, emails: o.emails, whatsapp: o.whatsapp, hours: o.hours, offices: [{ label: o.label, address: o.address }] };
  const courses = site.enquiryCourses;
  const embed = o.mapEmbedUrl && /^https:\/\/(www\.google\.com|maps\.google\.com)\/maps/i.test(o.mapEmbedUrl) ? o.mapEmbedUrl : undefined;
  const mapUrl = (_addr: string) => o.mapUrl;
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
      <div className={`${ui.section} grid gap-8 lg:grid-cols-[1fr_1.2fr]`}>
        <div className="min-w-0 space-y-5">
          {c.whatsapp && (
            <a href={waLink(c.whatsapp, `Hello ${site.name}, I would like some guidance.`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#1FA855] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 sm:w-auto">
              Chat on WhatsApp<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {c.phones.length > 0 && (
            <section className={ui.card} aria-labelledby="ph">
              <h2 id="ph" className={ui.h3}>Phone</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {c.phones.map((p) => <li key={p}><a className="font-medium text-slate-800 hover:text-[var(--accent,#E0243A)] hover:underline" href={telLink(p)}>{p}</a></li>)}
              </ul>
            </section>
          )}
          {c.emails.length > 0 && (
            <section className={ui.card} aria-labelledby="em">
              <h2 id="em" className={ui.h3}>Email</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {c.emails.map((e) => <li key={e}><a className="font-medium text-slate-800 [overflow-wrap:anywhere] hover:text-[var(--accent,#E0243A)] hover:underline" href={`mailto:${e}`}>{e}</a></li>)}
              </ul>
            </section>
          )}
          {c.offices.map((o) => (
            <section key={o.address} className={ui.card}>
              <h2 className={ui.h3}>{o.label}</h2>
              <address className="mt-2 text-sm not-italic text-slate-700">{o.address}</address>
              <a className="mt-2 inline-block text-sm font-semibold text-[var(--navy,#0B2559)] underline underline-offset-2" href={mapUrl(o.address)} target="_blank" rel="noopener noreferrer">
                View on map<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </section>
          ))}
          {embed && (
            <div className="hm-map"><iframe src={embed} title={`Map: ${o.label}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></div>
          )}
          <p className={ui.muted}>Office hours: {c.hours}</p>
        </div>
        <div className="min-w-0">
          <EnquiryForm courses={courses} courseGroups={options.courseGroups} cities={options.cities} heading="Send us an enquiry" />
        </div>
      </div>
    </>
  );
}
