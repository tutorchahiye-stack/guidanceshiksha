import Link from "next/link";
import Image from "next/image";
import type { SiteConfig, Heading, ParticipatingInstitute, ScholarshipStrip, Testimonial } from "@/sites/types";
import type { Post } from "@/data/posts";
import type { YoutubeVideo, CatalogDepartment } from "@/server/content/catalog";
import { Section } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { Accordion } from "@/components/ui/Accordion";
import { EnquiryForm } from "@/components/ui/EnquiryForm";
import { NoticeTabs, type TabData } from "./NoticeTabs";
import { CoursesExplorer, type DeptData } from "./CoursesExplorer";
import { YoutubeGrid } from "./YoutubeGrid";
import type { EnquiryOptions, HeadOffice, HomeCollege } from "./data";
import { ImageStrip } from "./ImageStrip";
import "@/styles/home.css";

const ext = (h: string) => /^https?:/.test(h);
const initials = (n: string) => n.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "C";
const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

function Anchor({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return ext(href)
    ? <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    : <Link className={className} href={href}>{children}</Link>;
}

/* (c) Latest Updates & Enquiry */
export function UpdatesSection({ site, tabs, options }: { site: SiteConfig; tabs: TabData[]; options: EnquiryOptions }) {
  const u = site.home.updates;
  return (
    <Section id="updates" title={u.heading.title} subtitle={u.heading.subtitle}>
      <div className="hm-ue">
        {tabs.length > 0 && <NoticeTabs tabs={tabs} />}
        <div className="card hm-fc" id="enquiry">
          <div className="fh">
            <span className="ib"><Icon n="chat" /></span>
            <div><h3 style={{ fontSize: 19 }}>{u.enquiryTitle}</h3><small>{u.enquirySubtitle}</small></div>
          </div>
          <EnquiryForm siteKey={site.key} courses={site.enquiryCourses} courseGroups={options.courseGroups} cities={options.cities} source="Home Updates" submitLabel="Request Callback" />
        </div>
      </div>
    </Section>
  );
}

/* (d) About: light card, dark text (readable), stats as trust badges, download buttons */
export function AboutSection({ about, stats, downloads }: { about: SiteConfig["home"]["about"]; stats: { icon: string; value: string; label: string; auto?: string }[]; downloads: { label: string; href: string }[] }) {
  const badges = stats.map((s) => (s.auto ? { icon: "shield", value: "Verified", label: "Details from official college websites" } : s));
  if (!badges.some((b) => /free/i.test(b.value))) badges.push({ icon: "heart", value: "Free", label: "Counselling, no hidden charges" });
  const dls = downloads.slice(0, 2);
  return (
    <section id="about" className="alt" aria-labelledby="about-h">
      <div className="wrap">
        <div className="hm-about">
          <div>
            <h2 id="about-h">{about.heading.title}</h2>
            <p className="hm-sub">{about.heading.subtitle}</p>
            {about.paragraphs.map((p) => <p key={p}>{p}</p>)}
            <ul className="hm-ticks">{about.highlights.map((h) => <li key={h}><Icon n="check" />{h}</li>)}</ul>
            <div className="hm-btns">
              <Anchor className="btn" href={about.cta.href}>{about.cta.label} <Icon n="arrow" /></Anchor>
              {dls.map((d, i) => (
                <Anchor key={d.label} className={`btn ${i === 0 ? "navy" : "ghost"}`} href={d.href}><Icon n="dl" /> {d.label}</Anchor>
              ))}
            </div>
          </div>
          <div>
            {about.image && <div className="hm-aimg"><Image src={about.image} alt={about.imageLabel} fill sizes="(max-width:900px) 100vw, 480px" loading="lazy" style={{ objectFit: "cover" }} /></div>}
            <div className="hm-trust">
              {badges.slice(0, 4).map((b) => (
                <div className="hm-tb" key={b.label}>
                  <span className="ib"><Icon n={b.icon} /></span>
                  <div><b>{b.value}</b><span>{b.label}</span></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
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

/* (f-h) Colleges: no images; IPU / NCR private / Deemed as three compact columns (tabs on phones, pure CSS) */
type Col = { id: string; heading: Heading; colleges: HomeCollege[]; viewAll: string };
export function CollegeColumns({ id = "colleges", title, subtitle, columns, limit = 8 }: { id?: string; title: string; subtitle?: string; columns: Col[]; limit?: number }) {
  const cols = columns.filter((c) => c.colleges.length);
  if (!cols.length) return null;
  return (
    <Section id={id} title={title} subtitle={subtitle}>
      <div className="hm-cols">
        {cols.map((c, i) => <input key={c.id} type="radio" name="hm-c" id={`hm-c${i}`} defaultChecked={i === 0} aria-label={c.heading.title} />)}
        <div className="hm-ctabs" aria-hidden="true">{cols.map((c, i) => <label key={c.id} htmlFor={`hm-c${i}`}>{c.heading.title}</label>)}</div>
        <div className="hm-cgrid" style={{ "--n": cols.length } as React.CSSProperties}>
          {cols.map((c) => (
            <div className="hm-cp" key={c.id} id={c.id}>
              <h3>{c.heading.title}</h3>
              {c.heading.subtitle && <p>{c.heading.subtitle}</p>}
              <ul className="hm-cl">
                {c.colleges.slice(0, limit).map((x) => (
                  <li className="hm-cr" key={x.href + x.name}>
                    <div>
                      <Link className="n" href={x.href}>{x.name}</Link>
                      {x.city && <small>{x.city}</small>}
                    </div>
                    <div className="hm-ac">
                      <Link href={x.href} aria-label={`View details: ${x.name}`}>View details</Link>
                      <button type="button" data-enq={x.name}>Enquire</button>
                    </div>
                  </li>
                ))}
              </ul>
              <Link className="hm-more" href={c.viewAll}>View all {c.heading.title} <Icon n="arrow" /></Link>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* Participating Institutes: two-row CSS marquee (row 1 left, row 2 right), pause on hover */
function Tile({ i, link, known }: { i: ParticipatingInstitute; link: boolean; known?: string[] }) {
  const inner = (
    <>
      {i.logo ? <Image src={i.logo} alt="" width={44} height={44} loading="lazy" /> : <span className="bg" aria-hidden="true">{initials(i.name)}</span>}
      <span className="t">{i.name}</span>
    </>
  );
  if (link && known?.includes(i.slug)) return <Link className="hm-mi" href={`/colleges/${i.slug}`}>{inner}</Link>;
  if (link && i.url) return <a className="hm-mi" href={i.url} target="_blank" rel="noopener noreferrer">{inner}</a>;
  return <div className="hm-mi">{inner}</div>;
}
function MarqueeRow({ items, rev, known }: { items: ParticipatingInstitute[]; rev?: boolean; known?: string[] }) {
  let base = items;
  while (base.length > 0 && base.length < 10) base = [...base, ...items];
  return (
    <div className={`hm-mr${rev ? " rev" : ""}`}>
      <div className="hm-mg">{base.map((i, k) => <Tile key={i.slug + k} i={i} link known={known} />)}</div>
      <div className="hm-mg" aria-hidden="true">{base.map((i, k) => <Tile key={i.slug + k} i={i} link={false} />)}</div>
    </div>
  );
}
export function InstitutesSection({ heading, items, known }: { heading: Heading; items?: ParticipatingInstitute[]; known?: string[] }) {
  if (!items?.length) return null;
  const odd = items.filter((_, k) => k % 2 === 0);
  const even = items.filter((_, k) => k % 2 === 1);
  return (
    <Section id="institutes" title={heading.title} subtitle={heading.subtitle} alt>
      <div className="hm-mq">
        <MarqueeRow items={odd.length ? odd : items} known={known} />
        <MarqueeRow items={even.length ? even : [...items].reverse()} rev known={known} />
      </div>
      <p className="hm-vall"><Link className="btn navy" href="/participating-institutes">View all institutes <Icon n="arrow" /></Link></p>
    </Section>
  );
}

/* (i) Popular courses: department chips + top course cards */
export function CoursesSection({ heading, depts, fallback }: { heading: Heading; depts: CatalogDepartment[]; fallback: SiteConfig["home"]["courseDepts"] }) {
  const data: DeptData[] = depts.length
    ? depts.map((d) => ({ slug: d.slug, title: d.title, icon: d.icon || "cap", courses: d.courses.map((c) => ({ name: c.name, slug: c.slug, level: c.level, duration: c.duration })) }))
    : fallback.map((d) => ({ slug: d.slug, title: d.title, icon: d.icon, courses: d.courses.map((name) => ({ name })) }));
  if (!data.length) return null;
  return (
    <Section id="courses" title={heading.title} subtitle={heading.subtitle}>
      <CoursesExplorer depts={data} />
    </Section>
  );
}

/* (j) Process: step cards with arrows and a subtle CSS entrance animation */
export function StepsSection({ items, heading }: { items: SiteConfig["home"]["steps"]; heading: Heading }) {
  return (
    <Section id="process" title={heading.title} subtitle={heading.subtitle} alt>
      <ol className="hm-steps">
        {items.map((s, k) => (
          <li className="hm-step" key={s.title} style={{ animationDelay: `${k * 60}ms` }}>
            <span className="no" aria-hidden="true">{k + 1}</span>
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

/* (l) Testimonials, Google-review style, generic labels */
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
              <div className="nm"><b>{t.name}</b><small>Google review</small></div>
              <Icon n="g" className="g" />
            </div>
            <div className="stars" role="img" aria-label={`${t.rating ?? 5} out of 5 stars`}>{[0, 1, 2, 3, 4].map((k) => <Icon key={k} n="star" className={k < (t.rating ?? 5) ? "f" : "f off"} />)}</div>
            <blockquote>{t.text}</blockquote>
          </figure>
        ))}
      </div>
    </Section>
  );
}

/* YouTube: latest videos of the site playlist; hidden when there is none */
export function YoutubeSection({ videos }: { videos: YoutubeVideo[] }) {
  if (!videos.length) return null;
  const pl = videos[0].playlistId;
  return (
    <Section id="videos" title="Watch & Learn" subtitle="Latest videos from our YouTube channel">
      <YoutubeGrid videos={videos.slice(0, 8).map((v) => ({ id: v.id, title: v.title, thumbnail: v.thumbnail }))} />
      <p className="hm-vall"><a className="btn navy" href={`https://www.youtube.com/playlist?list=${encodeURIComponent(pl)}`} target="_blank" rel="noopener noreferrer">View playlist on YouTube <Icon n="arrow" /></a></p>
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
            <div className="im" aria-hidden="true"><span>{p.category}</span></div>
            <div className="bd">
              <small>{fdate(p.date)} | {p.category}</small>
              <h3><Link href={`/${p.type}/${p.slug}`}>{p.title}</Link></h3>
              <p>{p.excerpt}</p>
              <Link className="rm" href={`/${p.type}/${p.slug}`}>Read more <Icon n="arrow" /></Link>
            </div>
          </article>
        ))}
      </div>
      <p className="hm-vall"><Link className="btn navy" href="/news">News</Link> <Link className="btn navy" href="/blog">Blog <Icon n="arrow" /></Link></p>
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

/* (o) FAQ + Downloads: equal boxes, left aligned */
export function FaqDownloadsSection({ heading, faqs, downloads }: { heading: Heading; faqs: SiteConfig["home"]["faqs"]; downloads: SiteConfig["home"]["downloads"] }) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.slice(0, 6).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <Section id="faq" title={heading.title} subtitle={heading.subtitle} alt>
      <div className="hm-fd">
        <div className="card">
          <h3>Frequently Asked Questions</h3>
          <Accordion items={faqs.slice(0, 6)} />
          <p className="vall-w"><Link className="vall" href="/faq">All FAQs <Icon n="arrow" /></Link></p>
        </div>
        <div className="card" id="downloads">
          <h3>Brochures &amp; Downloads</h3>
          <div className="hm-dl">
            {downloads.slice(0, 6).map((d) => <Link key={d.label} href={d.href}><Icon n="file" /><span>{d.label}</span><Icon n="dl" /></Link>)}
          </div>
          <p className="vall-w"><Link className="vall" href="/downloads">All downloads <Icon n="arrow" /></Link></p>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </Section>
  );
}

/* (p) Get in touch: head office (single for all sites), map, form */
const SAFE_EMBED = /^https:\/\/(www\.google\.com|maps\.google\.com)\/maps/i;
export function ContactSection({ site, office, options }: { site: SiteConfig; office: HeadOffice; options: EnquiryOptions }) {
  const h = site.home.contactHeading;
  const embed = office.mapEmbedUrl && SAFE_EMBED.test(office.mapEmbedUrl) ? office.mapEmbedUrl : undefined;
  return (
    <Section id="contact" title={h.title} subtitle={h.subtitle}>
      <div className="hm-ct">
        <div>
          <div className="hm-cards">
            {office.phones.length > 0 && <div className="hm-kc"><span className="ib"><Icon n="phone" /></span><div><b>Call us</b>{office.phones.slice(0, 2).map((p) => <a key={p} href={tel(p)}>{p}</a>)}</div></div>}
            {office.emails.length > 0 && <div className="hm-kc"><span className="ib"><Icon n="mail" /></span><div><b>Email</b>{office.emails.slice(0, 2).map((p) => <a key={p} href={`mailto:${p}`}>{p}</a>)}</div></div>}
            <div className="hm-kc wide"><span className="ib"><Icon n="pin" /></span><div><b>{office.label}</b><span className="v">{office.address}</span></div></div>
            <div className="hm-kc wide"><span className="ib"><Icon n="clock" /></span><div><b>Timings</b><span className="v">{office.hours}</span></div></div>
          </div>
          <div className="hm-map">
            {embed ? (
              <iframe src={embed} title={`Map: ${office.label}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            ) : (
              <div className="fb"><div><p style={{ marginBottom: 10 }}>{office.address}</p><a className="btn navy" href={office.mapUrl} target="_blank" rel="noopener noreferrer"><Icon n="pin" /> Open in Google Maps</a></div></div>
            )}
          </div>
          <div className="hm-btns" style={{ marginTop: 12 }}>
            {embed && <a className="btn ghost" href={office.mapUrl} target="_blank" rel="noopener noreferrer"><Icon n="pin" /> Open in Google Maps</a>}
            {office.whatsapp && <a className="btn" href={`https://wa.me/${office.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"><Icon n="chat" /> WhatsApp</a>}
            <Link className="btn navy" href="/contact">All contact details</Link>
          </div>
        </div>
        <div className="card hm-fc">
          <div className="fh">
            <span className="ib"><Icon n="mail" /></span>
            <div><h3 style={{ fontSize: 19 }}>Send a message</h3><small>We usually respond within one working day.</small></div>
          </div>
          <EnquiryForm siteKey={site.key} courses={site.enquiryCourses} courseGroups={options.courseGroups} cities={options.cities} source="Home Contact" submitLabel="Send" />
        </div>
      </div>
    </Section>
  );
}
