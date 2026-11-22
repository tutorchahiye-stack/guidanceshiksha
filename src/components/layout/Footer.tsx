import Link from "next/link";
import type { SiteConfig } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";
import { SocialLinks } from "./SocialLinks";
import { LogoImage } from "@/components/ui/LogoImage";
import type { ChromeData } from "./chrome-data";

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

/** Slash-separated inline links (SEO link block): "B.Tech CSE / B.Tech ECE / BBA ..." */
function Slashes({ items }: { items: { name: string; href: string }[] }) {
  return <span className="ft-sl">{items.map((c, i) => <Link key={c.href + i} href={c.href}>{c.name}</Link>)}</span>;
}

/** Compact footer: big brand name, head-office contact (single, Guidance Shiksha), SEO programme links from the DB, policies. */
export function Footer({ site, data }: { site: SiteConfig; data: Pick<ChromeData, "programmes" | "topColleges" | "hq"> }) {
  const { hq, programmes, topColleges } = data;
  const year = new Date().getFullYear();
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ft-top">
          <div className="ft-brand">
            <Link href="/" className="ft-logo" aria-label={`${site.name} home`}>
              <LogoImage siteKey={site.key} name={site.name} white height={52} fallback={<span className="ft-name">{site.name}</span>} />
            </Link>
            <p className="ft-tag">{site.tagline}</p>
          </div>
          <div className="ft-act">
            <Link className="btn reg" href={site.cta.href} prefetch>{site.cta.label} <Icon n="arrow" /></Link>
            <button type="button" className="btn out" data-enq="">Enquire Now</button>
            <SocialLinks social={site.contact.social} />
          </div>
        </div>

        <div className="ft-grid">
          <div className="ft-about">
            <h4>About Us</h4>
            <p>{site.about}</p>
          </div>
          <nav aria-label="Useful links">
            <h4>Useful Links</h4>
            <ul className="ft-links">{site.footer.usefulLinks.map((l) => <li key={l.label}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
          <div className="ft-contact">
            <h4>Head Office</h4>
            <ul>
              {hq.address && <li><Icon n="pin" /><span><b>{hq.name}</b>{hq.address} <a className="ft-map" href={hq.mapUrl} target="_blank" rel="noopener">View on map</a></span></li>}
              {hq.phones.length > 0 && <li><Icon n="phone" /><span>{hq.phones.map((p) => <a key={p} href={tel(p)}>{p}</a>)}</span></li>}
              {hq.emails.length > 0 && <li><Icon n="mail" /><span>{hq.emails.map((p) => <a key={p} href={`mailto:${p}`}>{p}</a>)}</span></li>}
              {hq.hours && <li><Icon n="clock" /><span>{hq.hours}</span></li>}
            </ul>
          </div>
        </div>

        {programmes.length > 0 && (
          <section className="ft-seo" aria-label="Explore programmes">
            <h4>Explore Programmes</h4>
            {programmes.map((p) => (
              <p key={p.slug} className="ft-grp">
                <b><Link href={`/courses#${p.slug}`}>{p.dept}</Link></b>
                <Slashes items={p.courses} />
              </p>
            ))}
          </section>
        )}
        {topColleges.length > 0 && (
          <section className="ft-seo" aria-label="Top colleges">
            <h4>Top Colleges</h4>
            <p><Slashes items={[...topColleges, { name: "View all colleges", href: "/colleges" }]} /></p>
          </section>
        )}

        <p className="ft-dis"><b>Disclaimer:</b> {site.disclaimer}</p>
        <div className="ft-bottom">
          <span>&copy; {year} {site.name}, a brand of {site.legalEntity}. All rights reserved.</span>
          <nav aria-label="Policies">
            {site.footer.policies.map((l) => <Link key={l.label} href={l.href}>{l.label}</Link>)}
            {site.footer.sisterSites?.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener">{s.label}</a>)}
          </nav>
        </div>
      </div>
    </footer>
  );
}
