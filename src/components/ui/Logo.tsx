import Link from "next/link";
import type { SiteConfig } from "@/sites/types";
import { LogoImage } from "./LogoImage";

/** Brand logo link. Uses the real logo image (white artwork on the dark header/footer; `light` = dark-background variant), with the text logo as fallback. */
export function Logo({ site, light, className = "", priority }: { site: SiteConfig; light?: boolean; className?: string; priority?: boolean }) {
  const text = (
    <>
      <span className="logo" aria-hidden="true">{site.shortName}</span>
      <span className="lgt"><b>{site.name}</b><small>{site.tagline}</small></span>
    </>
  );
  return (
    <Link href="/" className={`lgo lgo-img ${light ? "lgo-l" : ""} ${className}`.trim()} aria-label={`${site.name} home`}>
      <LogoImage siteKey={site.key} name={site.name} white height={light ? 44 : 40} priority={priority} fallback={text} />
    </Link>
  );
}
