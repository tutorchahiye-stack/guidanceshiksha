import type { NavItem, SiteConfig } from "@/sites/types";
import { Logo } from "@/components/ui/Logo";
import { NavMenu } from "./NavMenu";

/** Sticky navigation bar (logo, menu, prominent Register button). `nav` = catalogue menus built from the DB (see chrome-data.ts); falls back to the static site nav. */
export function Header({ site, nav }: { site: SiteConfig; nav?: NavItem[] }) {
  return (
    <header className="hd">
      <div className="hd-in">
        <Logo site={site} priority className="hd-logo" />
        <NavMenu nav={nav ?? site.nav} cta={site.cta} phone={site.contact.phones[0]} whatsapp={site.contact.whatsapp} />
      </div>
    </header>
  );
}
