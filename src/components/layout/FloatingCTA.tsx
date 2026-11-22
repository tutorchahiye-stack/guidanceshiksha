"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { SiteConfig } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";

/** Show labels for this long, then collapse the pills to icons (also collapses on first scroll). */
const EXPANDED_MS = 8000;

/**
 * Desktop: "Enquire Now" + WhatsApp pills fixed bottom-right; they collapse to icon-only after ~8s or on scroll (expand again on hover / focus).
 * Mobile (<= 860px): the pills are hidden and a bottom action bar (Call / WhatsApp / Register) is shown; the page reserves space for it.
 */
export function FloatingCTA({ site }: { site: SiteConfig }) {
  const phone = site.contact.phones[0];
  const wa = site.contact.whatsapp;
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setCompact(true), EXPANDED_MS);
    const onScroll = () => { if (window.scrollY > 80) setCompact(true); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener("scroll", onScroll); };
  }, []);

  return (
    <>
      <div className="fl" data-compact={compact ? "1" : undefined} role="complementary" aria-label="Quick actions">
        <button type="button" className="fl-p fl-enq" data-enq="" aria-label="Enquire now"><Icon n="file" /><span>Enquire Now</span></button>
        {wa && <a className="fl-p fl-wa" href={`https://wa.me/${wa}`} target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><Icon n="chat" /><span>WhatsApp</span></a>}
      </div>
      <div className="fl-bar" role="navigation" aria-label="Quick contact">
        {phone && <a className="c" href={`tel:${phone.replace(/[^\d+]/g, "")}`}><Icon n="phone" />Call</a>}
        {wa && <a className="w" href={`https://wa.me/${wa}`} target="_blank" rel="noopener"><Icon n="chat" />WhatsApp</a>}
        <Link className="r" href={site.cta.href}>{site.cta.label}</Link>
      </div>
    </>
  );
}
