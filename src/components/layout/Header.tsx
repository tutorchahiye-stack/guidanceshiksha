import type { SiteConfig } from "@/sites/types";
import { Logo } from "@/components/ui/Logo";
import { NavMenu } from "./NavMenu";

/** Sticky navigation bar (logo, menu, prominent Register button). Driven entirely by SiteConfig. */
export function Header({ site }: { site: SiteConfig }) {
  return (
    <header className="navbar">
      <div className="wrap">
        <Logo site={site} priority />
        <NavMenu nav={site.nav} cta={site.cta} phone={site.contact.phones[0]} whatsapp={site.contact.whatsapp} />
      </div>
    </header>
  );
}
