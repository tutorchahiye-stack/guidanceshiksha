import type { NavItem, SiteConfig } from "@/sites/types";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { NavMenu } from "./NavMenu";

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

/** Slim top bar (desktop/tablet) + sticky navigation bar (logo, menu, prominent Register button). `nav` = catalogue menus built from the DB (see chrome-data.ts); falls back to the static site nav. */
export function Header({ site, nav }: { site: SiteConfig; nav?: NavItem[] }) {
  const phone = site.contact.phones[0];
  const email = site.contact.emails[0];
  return (
    <>
      <div className="hd-top">
        <div className="hd-top-in">
          <p className="hd-top-l"><span className="hd-live" aria-hidden="true" />{site.cta.sub ?? "Admissions open"} <b>&middot;</b> Free counselling for every student</p>
          <p className="hd-top-r">
            {phone && <a href={tel(phone)}><Icon n="phone" /> {phone}</a>}
            {email && <a href={`mailto:${email}`}><Icon n="mail" /> {email}</a>}
            {site.contact.whatsapp && <a className="wa" href={`https://wa.me/${site.contact.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"><Icon n="wa-b" /> WhatsApp</a>}
          </p>
        </div>
      </div>
      <header className="hd">
        <div className="hd-in">
          <Logo site={site} priority className="hd-logo" />
          <NavMenu nav={nav ?? site.nav} cta={site.cta} phone={phone} whatsapp={site.contact.whatsapp} />
        </div>
      </header>
    </>
  );
}
