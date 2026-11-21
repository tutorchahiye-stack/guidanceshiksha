import Link from "next/link";
import type { SiteConfig } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";

/** Desktop side tabs (Enquire / WhatsApp) + mobile bottom action bar. Enquire opens the global EnquiryModal. */
export function FloatingCTA({ site }: { site: SiteConfig }) {
  const phone = site.contact.phones[0];
  const wa = site.contact.whatsapp;
  return (
    <>
      <div className="ft">
        <button type="button" data-enq="" style={{ background: "var(--red)" }}><Icon n="file" />Enquire Now</button>
        {wa && <a href={`https://wa.me/${wa}`} style={{ background: "#1B8A3A" }} target="_blank" rel="noopener"><Icon n="chat" />WhatsApp</a>}
      </div>
      <div className="mb">
        {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} style={{ background: "var(--navy)" }}><Icon n="phone" />Call</a>}
        {wa && <a href={`https://wa.me/${wa}`} style={{ background: "#1B8A3A" }} target="_blank" rel="noopener"><Icon n="chat" />WhatsApp</a>}
        <Link href={site.cta.href} style={{ background: "var(--red)" }}>{site.cta.label}</Link>
      </div>
    </>
  );
}
