import Link from "next/link";
import type { SiteConfig } from "@/sites/types";
import { LogoImage } from "./LogoImage";

/** Brand logo link. Uses the real logo image (colour artwork by default; pass `dark` on dark backgrounds to get the white variant), with the text logo as fallback. */
export function Logo({ site, light, dark, className = "", priority }: { site: SiteConfig; light?: boolean; dark?: boolean; className?: string; priority?: boolean }) {
  const text = (
    <>
      <span className="logo" aria-hidden="true">{site.shortName}</span>
      <span className="lgt"><b>{site.name}</b><small>{site.tagline}</small></span>
    </>
  );
  return (
    <Link href="/" className={`lgo lgo-img ${light ? "lgo-l" : ""} ${className}`.trim()} aria-label={`${site.name} home`}>
      <LogoImage siteKey={site.key} name={site.name} white={dark} priority={priority} fallback={text} />
    </Link>
  );
}
