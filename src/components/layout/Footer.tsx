import Link from "next/link";
import type { SiteConfig } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { SocialLinks } from "./SocialLinks";

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

export function Footer({ site }: { site: SiteConfig }) {
  const c = site.contact;
  const year = new Date().getFullYear();
  return (
    <footer>
      <div className="wrap">
        <div className="fb">
          <Logo site={site} light />
          <SocialLinks social={c.social} />
        </div>
        <div className="fcta">
          <div>
            <h3>{site.home.finalCta.title}</h3>
            <p>{site.home.finalCta.text}</p>
          </div>
          <div>
            <Link className="btn yel lg pulse" href={site.cta.href}>{site.cta.label} <Icon n="arrow" /></Link>
            <button type="button" className="btn out lg" data-enq="">Enquire Now</button>
          </div>
        </div>
        <div className="fg">
          <div>
            <h4>About Us</h4>
            <p className="fab">{site.about}</p>
          </div>
          <nav aria-label="Useful links">
            <h4>Useful Links</h4>
            <ul className="bl">{site.footer.usefulLinks.map((l) => <li key={l.label}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
          <nav aria-label="Policies">
            <h4>Policies</h4>
            <ul className="bl">{site.footer.policies.map((l) => <li key={l.label}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
          <div>
            <h4>Contact Us</h4>
            <ul className="fci">
              {c.offices.map((o) => <li key={o.label}><Icon n="pin" /><span><b>{o.label}</b>{o.address}</span></li>)}
              {c.phones.length > 0 && <li><Icon n="phone" /><span>{c.phones.map((p, i) => <span key={p}>{i > 0 && <br />}<a href={tel(p)}>{p}</a></span>)}</span></li>}
              {c.emails.length > 0 && <li><Icon n="mail" /><span>{c.emails.map((p, i) => <span key={p}>{i > 0 && <br />}<a href={`mailto:${p}`}>{p}</a></span>)}</span></li>}
              {c.hours && <li><Icon n="clock" /><span>{c.hours}</span></li>}
            </ul>
          </div>
        </div>
        {site.categories.length > 0 && (
          <div className="fc">
            <h4>Explore Programmes</h4>
            <div className="sl">
              {site.categories.map((k, i) => <span key={k.label}>{i > 0 && <i aria-hidden="true">/</i>}<Link href={k.href}>{k.label}</Link></span>)}
            </div>
          </div>
        )}
        {site.footer.sisterSites && site.footer.sisterSites.length > 0 && (
          <div className="fc">
            <h4>Our Other Sites</h4>
            <div className="sl">
              {site.footer.sisterSites.map((s, i) => <span key={s.url}>{i > 0 && <i aria-hidden="true">/</i>}<a href={s.url} target="_blank" rel="noopener">{s.label}</a></span>)}
            </div>
          </div>
        )}
        <p className="fdis"><b>Disclaimer:</b> {site.disclaimer}</p>
        <div className="copy">&copy; {year} {site.name}, a brand of {site.legalEntity}. All rights reserved.</div>
      </div>
    </footer>
  );
}
