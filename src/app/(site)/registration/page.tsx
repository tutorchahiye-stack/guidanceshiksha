import type { Metadata } from "next";
import "@/app/portal.css";
import { PortalApp } from "@/components/portal/PortalApp";
import type { PortalSite } from "@/components/portal/types";
import { getSite } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return { title: "Registration", description: `Candidate registration and application portal – ${site.name}.`, robots: { index: false } };
}

export default async function RegistrationPage() {
  const site = await getSite();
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
