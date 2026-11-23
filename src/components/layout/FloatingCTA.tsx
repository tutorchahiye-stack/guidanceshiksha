import Link from "next/link";
import type { SiteConfig } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";

/**
 * Desktop (> 860px): one compact vertical strip on the right edge, vertically centred: Enquire / WhatsApp / Register (small text buttons).
 * Mobile: no bottom bar; a small unobtrusive pair (WhatsApp icon + Enquire) floats bottom-right. Server component; the enquiry opens through data-enq.
 */
export function FloatingCTA({ site }: { site: SiteConfig }) {
  const wa = site.contact.whatsapp;
  const waHref = wa ? `https://wa.me/${wa.replace(/\D/g, "")}` : "";
  return (
    <>
      <div className="fl" role="complementary" aria-label="Quick actions">
        <button type="button" className="fl-b fl-enq" data-enq="">Enquire</button>
        {waHref && <a className="fl-b fl-wa" href={waHref} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        <Link className="fl-b fl-reg" href={site.cta.href} prefetch>Register</Link>
      </div>
      <div className="fl-m" role="complementary" aria-label="Quick contact">
        {waHref && <a className="fl-mw" href={waHref} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><Icon n="wa-w" /></a>}
        <button type="button" className="fl-me" data-enq="">Enquire</button>
      </div>
    </>
  );
}
