import type { Metadata } from "next";
import "@/app/portal.css";
import { PortalApp } from "@/components/portal/PortalApp";
import type { PortalSite } from "@/components/portal/types";
import { getSiteByKey, type SiteParams } from "@/lib/site";

/** ISR: static per site, regenerated at most every 86400s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 86400;

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const site = getSiteByKey((await params).site);
  return { title: "Registration", description: `Candidate registration and application portal – ${site.name}.`, robots: { index: false } };
}

export default async function RegistrationPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const portalSite: PortalSite = {
    key: site.key,
    name: site.name,
    shortName: site.shortName,
    tagline: site.tagline,
    legalEntity: site.legalEntity,
    email: site.contact.emails[0] ?? "",
    phone: site.contact.phones[0] ?? "",
    address: site.contact.offices[0]?.address ?? "",
  };
  return (
    <section>
      <div className="wrap cnt2">
        <PortalApp site={portalSite} />
        <noscript><p>Please enable JavaScript to use the registration portal.</p></noscript>
      </div>
    </section>
  );
}
