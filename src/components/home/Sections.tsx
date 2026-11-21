import Link from "next/link";
import type { SiteConfig, Heading, ParticipatingInstitute, ScholarshipStrip, Testimonial } from "@/sites/types";
import type { Post } from "@/data/posts";
import { Section } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { Accordion } from "@/components/ui/Accordion";
import { EnquiryForm } from "@/components/ui/EnquiryForm";
import { NoticeTabs, type TabData } from "./NoticeTabs";
import { InstitutesGrid } from "./InstitutesGrid";
import { StatsCounters } from "./StatsCounters";
import type { HomeCollege } from "./data";
import { ImageStrip } from "./ImageStrip";
import { DeptImage } from "@/components/ui/DeptImage";
import { deptImage } from "@/lib/dept-images";
import Image from "next/image";

const ext = (h: string) => /^https?:/.test(h);
const initials = (n: string) => n.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "C";
const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

function Anchor({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return ext(href)
    ? <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    : <Link className={className} href={href}>{children}</Link>;
}

/* (c) Latest Updates & Enquiry */
export function UpdatesSection({ site, tabs }: { site: SiteConfig; tabs: TabData[] }) {
  const u = site.home.updates;
  return (
    <Section id="updates" title={u.heading.title} subtitle={u.heading.subtitle}>
      <div className="ue">
        <NoticeTabs tabs={tabs} />
        <div className="card fcard" id="enquiry">
          <div className="fh">
            <span className="ib"><Icon n="chat" /></span>
            <div><h3 style={{ fontSize: 19 }}>{u.enquiryTitle}</h3><small>{u.enquirySubtitle}</small></div>
          </div>
          <EnquiryForm siteKey={site.key} courses={site.enquiryCourses} source="Home Updates" submitLabel="Request Callback" />
        </div>
      </div>
    </Section>
  );
}

/* (d) About */
export function AboutSection({ about }: { about: SiteConfig["home"]["about"] }) {
  return (
    <Section id="about" title={about.heading.title} subtitle={about.heading.subtitle} alt>
      <div className="two about">
        <div>
          {about.paragraphs.map((p) => <p key={p}>{p}</p>)}
          <ul className="hl">{about.highlights.map((h) => <li key={h}><Icon n="check" />{h}</li>)}</ul>
          <Anchor className="btn" href={about.cta.href}>{about.cta.label} <Icon n="arrow" /></Anchor>
        </div>
        {about.image
          ? <div className="aimg"><Image src={about.image} alt={about.imageLabel} width={800} height={600} sizes="(max-width:860px) 100vw, 520px" loading="lazy" /></div>
          : <div className="imgph" role="img" aria-label={about.imageLabel}>{about.imageLabel}</div>}
      </div>
    </Section>
  );
}

/* (e) Stats */
export function StatsSection({ items }: { items: { icon: string; value: string; label: string }[] }) {
  if (!items.length) return null;
  return (
    <section className="st-sec" aria-label="Highlights">
      <div className="wrap"><StatsCounters items={items} /></div>
    </section>
  );
}

/* Cross-promotion strip (config driven: site.home.promo) */
export function PromoStrip({ promo }: { promo?: SiteConfig["home"]["promo"] }) {
  if (!promo) return null;
  return (
    <section className="promo" aria-label={promo.name}>
      <div className="wrap">
        {promo.image ? (
          <ImageStrip href={promo.cta.href} image={promo.image} mobileImage={promo.mobileImage} alt={promo.alt ?? promo.name} cta={promo.cta.label} />
        ) : (
        <div className="strip s-yel">
          <span className="ib"><Icon n="cap" /></span>
          <div><b>{promo.name}</b><span>{promo.text}</span></div>
          <Anchor className="btn navy" href={promo.cta.href}>{promo.cta.label} <Icon n="arrow" /></Anchor>
        </div>
        )}
      </div>
    </section>
  );
}

/* (f-h) college cards */
function CollegeCard({ c }: { c: HomeCollege }) {
  return (
    <article className="cc">
      <div className="im" aria-hidden="true">{initials(c.shortName ?? c.name)}</div>
      <div className="bd">
        {(c.tag || c.city) && <span className="chip">{[c.tag, c.city].filter(Boolean).join(" | ")}</span>}
        <h3><Link href={c.href}>{c.name}</Link></h3>
        {c.courses && c.courses.length > 0 && <p className="cr">{c.courses.slice(0, 4).join(" | ")}</p>}
        <div className="ac">
          <Link className="btn ghost" href={c.href}>View Details</Link>
          <button type="button" className="btn" data-enq={c.name}>Enquire</button>
        </div>
      </div>
    </article>
  );
}

/** Top-N college cards for one group. Renders nothing when the group has no data. */
export function CollegeGroupSection({ id, heading, colleges, viewAll, alt, limit = 6 }: { id: string; heading: Heading; colleges: HomeCollege[]; viewAll: string; alt?: boolean; limit?: number }) {
  if (!colleges.length) return null;
  return (
    <Section id={id} title={heading.title} subtitle={heading.subtitle} alt={alt}>
      <div className="grid3">{colleges.slice(0, limit).map((c) => <CollegeCard key={c.href + c.name} c={c} />)}</div>
      <p className="center"><Link className="btn navy" href={viewAll}>View all <Icon n="arrow" /></Link></p>
    </Section>
  );
}

/* Participating Institutes: driven only by site.home.participatingInstitutes */
export function InstitutesSection({ heading, items, known }: { heading: Heading; items?: ParticipatingInstitute[]; known?: string[] }) {
  if (!items?.length) return null;
  return (
    <Section id="institutes" title={heading.title} subtitle={heading.subtitle} alt>
      <InstitutesGrid items={items} known={known} />
      <p className="center"><Link className="btn navy" href="/participating-institutes">View all institutes <Icon n="arrow" /></Link></p>
    </Section>
  );
}

/* (i) Popular courses (department cards) */
export function CoursesSection({ heading, depts }: { heading: Heading; depts: SiteConfig["home"]["courseDepts"] }) {
  return (
    <Section id="courses" title={heading.title} subtitle={heading.subtitle}>
      <div className="dpts">
        {depts.map((d) => (
          <article className={`dpt${deptImage(d.slug) ? " has-im" : ""}`} key={d.slug}>
            <DeptImage dept={d.slug} name={d.title} />
            <span className="ib"><Icon n={d.icon} /></span>
            <h3><Link href={`/courses#${d.slug}`}>{d.title}</Link></h3>
            <ul className="chips">{d.courses.slice(0, 5).map((c) => <li key={c}>{c}</li>)}</ul>
            <div className="ac">
              <Link className="btn ghost" href={`/colleges?dept=${d.slug}`}>Colleges</Link>
              <button type="button" className="btn" data-enq={d.title}>Enquire</button>
            </div>
          </article>
        ))}
      </div>
      <p className="center"><Link className="btn navy" href="/courses">View all courses <Icon n="arrow" /></Link></p>
    </Section>
  );
}

/* (j) Process */
export function StepsSection({ items, heading }: { items: SiteConfig["home"]["steps"]; heading: Heading }) {
  return (
    <Section id="process" title={heading.title} subtitle={heading.subtitle} alt>
      <ol className="steps conn">
        {items.map((s) => (
          <li className="st" key={s.title}>
            <span className="ib"><Icon n={s.icon} /></span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/* (k) Scholarship strips */
const TONE: Record<ScholarshipStrip["tone"], string> = { red: "s-red", navy: "s-navy", green: "s-green", blue: "s-blue" };
export function ScholarshipSection({ heading, strips }: { heading: Heading; strips: ScholarshipStrip[] }) {
  if (!strips.length) return null;
  return (
    <Section id="scholarships" title={heading.title} subtitle={heading.subtitle}>
      <div className="strips">
        {strips.map((s) => s.image ? (
          <ImageStrip key={s.name} href={s.href} image={s.image} mobileImage={s.mobileImage} alt={s.alt ?? s.name} cta={s.cta} />
        ) : (
          <div className={`strip ${TONE[s.tone]}`} key={s.name}>
            <span className="ib"><Icon n={s.icon ?? "award"} /></span>
            <div><b>{s.name}</b><span>{s.text}</span></div>
            <Anchor className="btn yel" href={s.href}>{s.cta} <Icon n="arrow" /></Anchor>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* (l) Testimonials, Google-review style */
const AV = ["#1a73e8", "#d93025", "#188038", "#e37400", "#9334e6"];
export function TestimonialsSection({ items, heading }: { items: Testimonial[]; heading: Heading }) {
  if (!items.length) return null;
  return (
    <Section id="testimonials" title={heading.title} subtitle={heading.subtitle}>
      <div className="grid3">
        {items.map((t, i) => (
          <figure className="rvc" key={i}>
            <div className="top">
              <span className="av" style={{ background: AV[i % AV.length] }} aria-hidden="true">{initials(t.name)}</span>
              <div className="nm"><b>{t.name}</b><small>{t.role}</small></div>
              <Icon n="g" className="g" />
            </div>
            <div className="stars" role="img" aria-label={`${t.rating ?? 5} out of 5 stars`}>{[0, 1, 2, 3, 4].map((k) => <Icon key={k} n="star" className={k < (t.rating ?? 5) ? "f" : "f off"} />)}</div>
            <blockquote>{t.text}</blockquote>
            {t.todo && <span className="tbd">Sample - replace before launch</span>}
          </figure>
        ))}
      </div>
    </Section>
  );
}

/* (m) News & blog */
const fdate = (d: string) => {
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};
export function NewsSection({ heading, posts }: { heading: Heading; posts: Post[] }) {
  if (!posts.length) return null;
  return (
    <Section id="news" title={heading.title} subtitle={heading.subtitle} alt>
      <div className="grid3">
        {posts.map((p) => (
          <article className="nw" key={p.slug}>
            <div className="im" aria-hidden="true" />
            <div className="bd">
              <small>{fdate(p.date)} | {p.category}</small>
              <h3><Link href={`/news/${p.slug}`}>{p.title}</Link></h3>
              <p>{p.excerpt}</p>
              <Link className="rm" href={`/news/${p.slug}`}>Read more <Icon n="arrow" /></Link>
            </div>
          </article>
        ))}
      </div>
      <p className="center"><Link className="btn navy" href="/news">View all news <Icon n="arrow" /></Link></p>
    </Section>
  );
}

/* (n) Social strip */
const SOC: Record<string, { icon: string; bg: string }> = {
  facebook: { icon: "fb", bg: "#1877F2" },
  instagram: { icon: "ig", bg: "linear-gradient(45deg,#f09433,#dc2743 55%,#bc1888)" },
  linkedin: { icon: "in", bg: "#0A66C2" },
  youtube: { icon: "yt", bg: "#E00" },
  medium: { icon: "book", bg: "#1b1b1b" },
};
export function SocialSection({ heading, social }: { heading: Heading; social: { name: string; url: string }[] }) {
  if (!social.length) return null;
  return (
    <Section id="social" title={heading.title} subtitle={heading.subtitle}>
      <div className="sb" style={{ gridTemplateColumns: `repeat(auto-fit,minmax(min(100%,190px),1fr))` }}>
        {social.map((s) => {
          const m = SOC[s.name.toLowerCase()] ?? { icon: "chat", bg: "var(--navy)" };
          return <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" style={{ background: m.bg }}><Icon n={m.icon} />{s.name}</a>;
        })}
      </div>
    </Section>
  );
}

/* (o) FAQ + Downloads */
export function FaqDownloadsSection({ heading, faqs, downloads }: { heading: Heading; faqs: SiteConfig["home"]["faqs"]; downloads: SiteConfig["home"]["downloads"] }) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <Section id="faq" title={heading.title} subtitle={heading.subtitle} alt>
      <div className="fd">
        <div className="card">
          <h3>Frequently Asked Questions</h3>
          <Accordion items={faqs.slice(0, 6)} />
          <p className="vall-w"><Link className="vall" href="/faq">All FAQs <Icon n="arrow" /></Link></p>
        </div>
        <div className="card" id="downloads">
          <h3>Downloads</h3>
          <div className="dl">
            {downloads.map((d) => <Link key={d.label} href={d.href}><Icon n="file" />{d.label}<Icon n="dl" /></Link>)}
          </div>
          <p className="vall-w"><Link className="vall" href="/downloads">All downloads <Icon n="arrow" /></Link></p>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </Section>
  );
}

/* (p) Get in touch */
export function ContactSection({ site }: { site: SiteConfig }) {
  const c = site.contact;
  const office = c.offices[0];
  const map = office ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.address)}` : undefined;
  const h = site.home.contactHeading;
  return (
    <Section id="contact" title={h.title} subtitle={h.subtitle}>
      <div className="ct">
        <div className="card">
          <h3>Contact details</h3>
          <div className="cx">
            {c.phones.length > 0 && <div><Icon n="phone" /><span><b>Call us</b>{c.phones.slice(0, 2).map((p, i) => <span key={p}>{i > 0 && <br />}<a href={tel(p)}>{p}</a></span>)}</span></div>}
            {c.emails.length > 0 && <div><Icon n="mail" /><span><b>Email</b>{c.emails.slice(0, 2).map((p, i) => <span key={p}>{i > 0 && <br />}<a href={`mailto:${p}`}>{p}</a></span>)}</span></div>}
            {office && <div><Icon n="pin" /><span><b>{office.label}</b>{office.address}</span></div>}
            {c.hours && <div><Icon n="clock" /><span><b>Timings</b>{c.hours}</span></div>}
          </div>
          <div className="acts2">
            {map && <a className="btn ghost" href={map} target="_blank" rel="noopener noreferrer"><Icon n="pin" /> View on map</a>}
            {c.whatsapp && <a className="btn" href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer"><Icon n="chat" /> WhatsApp</a>}
            <Link className="btn navy" href="/contact">All contact details</Link>
          </div>
        </div>
        <div className="card fcard">
          <div className="fh">
            <span className="ib"><Icon n="mail" /></span>
            <div><h3 style={{ fontSize: 19 }}>Send a message</h3><small>We usually respond within one working day.</small></div>
          </div>
          <EnquiryForm siteKey={site.key} courses={site.enquiryCourses} source="Home Contact" submitLabel="Send" />
        </div>
      </div>
    </Section>
  );
}
