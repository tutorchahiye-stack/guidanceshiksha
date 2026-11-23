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
import { qrDataUri } from "@/lib/qr";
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

/* (c) Latest Updates & Enquiry: enquiry form FIRST (also on mobile), notices after; equal heights */
export function UpdatesSection({ site, tabs, options }: { site: SiteConfig; tabs: TabData[]; options: EnquiryOptions }) {
  const u = site.home.updates;
  return (
    <Section id="updates" title={u.heading.title} subtitle={u.heading.subtitle}>
      <div className="hm-ue">
        <div className="card hm-fc" id="enquiry">
          <div className="fh">
            <span className="ib"><Icon n="chat" /></span>
            <div><h3 style={{ fontSize: 18 }}>{u.enquiryTitle}</h3><small>{u.enquirySubtitle}</small></div>
          </div>
          <EnquiryForm siteKey={site.key} courses={site.enquiryCourses} courseGroups={options.courseGroups} cities={options.cities} source="Home Updates" submitLabel="Request Callback" />
        </div>
        {tabs.length > 0 && <NoticeTabs tabs={tabs} />}
      </div>
    </Section>
  );
}

/* (d) About: premium split card, icon feature tiles, trust badges with count-up, brochure button */
const isYear = (v: string) => /^(19|20)\d\d$/.test(v);
const countable = (v: string) => /^\d{1,3}(,\d{3})*\+?$/.test(v) && !isYear(v);
export function AboutSection({ siteKey, about, stats, downloads }: { siteKey: string; about: SiteConfig["home"]["about"]; stats: { icon: string; value: string; label: string; auto?: string }[]; downloads: { label: string; href: string }[] }) {
  const badges = stats.map((s) => (s.auto ? { icon: "shield", value: "Verified", label: "Details from official college websites" } : s));
  if (!badges.some((b) => /free/i.test(b.value))) badges.push({ icon: "heart", value: "Free", label: "Counselling, no hidden charges" });
  const dl = downloads.find((d) => /brochure/i.test(d.label)) ?? downloads[0];
  const HI = ["check", "shield", "users", "award", "trend", "heart"];
  return (
    <section id="about" className="alt" aria-labelledby="about-h">
      <div className="wrap">
        <div className="hm-about">
          <div className="hm-ab-l">
            <span className="hm-eyebrow">About us</span>
            <h2 id="about-h">{about.heading.title}</h2>
            <p className="hm-sub">{about.heading.subtitle}</p>
            {about.paragraphs.map((p) => <p key={p}>{p}</p>)}
            <ul className="hm-ticks">{about.highlights.map((h, i) => <li key={h}><span className="ib"><Icon n={HI[i % HI.length]} /></span><span>{h}</span></li>)}</ul>
            <div className="hm-btns">
              <Anchor className="btn" href={about.cta.href}>{about.cta.label} <Icon n="arrow" /></Anchor>
              {dl && <Anchor className="btn ghost" href={dl.href}><Icon n="dl" /> {dl.label}</Anchor>}
            </div>
          </div>
          <div className="hm-ab-r">
            <div className="hm-logo">
              <Image src={`/brand/${siteKey}_brand/${siteKey}-logo.webp`} alt={about.imageLabel} fill sizes="(max-width:900px) 90vw, 440px" loading="lazy" style={{ objectFit: "contain" }} />
            </div>
            <dl className="hm-stats">
              {badges.slice(0, 4).map((b) => (
                <div className="hm-st" key={b.label}>
                  <dt {...(countable(b.value) ? { "data-count": b.value } : {})}>{b.value}</dt>
                  <dd>{b.label}</dd>
                </div>
              ))}
            </dl>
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

/* (f-h) Colleges: no images; numbered rows, View details only, accent column headers, equal "View all" buttons. `focus` shows one column wide (jee/cuet: IPU). */
type Col = { id: string; heading: Heading; colleges: HomeCollege[]; viewAll: string; limit?: number };
export function CollegeColumns({ id = "colleges", title, subtitle, columns, limit = 10, focus }: { id?: string; title: string; subtitle?: string; columns: Col[]; limit?: number; focus?: string }) {
  const cols = columns.filter((c) => c.colleges.length);
  if (!cols.length) return null;
  const main = focus ? cols.find((c) => c.id === focus) : undefined;
  const list = (c: Col, n: number) => (
    <ol className="hm-cl">
      {c.colleges.slice(0, n).map((x, i) => (
        <li className="hm-cr" key={x.href + x.name}>
          <span className="no" aria-hidden="true">{i + 1}</span>
          <div><Link className="n" href={x.href}>{x.name}</Link>{x.city && <small>{x.city}</small>}</div>
          <Link className="hm-vd" href={x.href} aria-label={`View details: ${x.name}`}>View details</Link>
        </li>
      ))}
    </ol>
  );
  const more = (c: Col) => <Link className="btn navy hm-more" href={c.viewAll}>View all {c.heading.title} <Icon n="arrow" /></Link>;
  return (
    <Section id={id} title={title} subtitle={subtitle}>
      {main ? (
        <>
          <div className="hm-cp" id={main.id}>
            <h3 className="hm-ch"><span>{main.heading.title}</span></h3>
            <div className="hm-two">{list(main, 12)}</div>
          </div>
          <div className="hm-btnrow">{cols.map((c) => <span key={c.id}>{more(c)}</span>)}</div>
        </>
      ) : (
        <div className="hm-cgrid" style={{ "--n": cols.length } as React.CSSProperties}>
          {cols.map((c) => (
            <div className="hm-cp" key={c.id} id={c.id}>
              <h3 className="hm-ch"><span>{c.heading.title}</span></h3>
              {list(c, c.limit ?? limit)}
              {more(c)}
            </div>
          ))}
        </div>
      )}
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
    <div className={`hm-mr${rev ? " rev" : ""}`} style={{ "--d": `${Math.max(70, base.length * 4 + (rev ? 8 : 0))}s` } as React.CSSProperties}>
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

/* (i) Courses: one plain wrapped list of links (no tabs / cards) */
export function CoursesSection({ heading, depts, fallback, siteKey }: { heading: Heading; depts: CatalogDepartment[]; fallback: SiteConfig["home"]["courseDepts"]; siteKey: string }) {
  const data: DeptData[] = depts.length
    ? depts.map((d) => ({ slug: d.slug, title: d.title, icon: d.icon || "cap", courses: d.courses.map((c) => ({ name: c.name, slug: c.slug, level: c.level, duration: c.duration })) }))
    : fallback.map((d) => ({ slug: d.slug, title: d.title, icon: d.icon, courses: d.courses.map((name) => ({ name })) }));
  if (!data.length) return null;
  return (
    <Section id="courses" title={heading.title} subtitle={heading.subtitle}>
      <CoursesExplorer depts={data} siteKey={siteKey} />
    </Section>
  );
}

/* (j) Process: clickable step cards with arrows + a Start Registration button */
const stepHref = (t: string) =>
  /counsel|guidance|talk/i.test(t) ? "/contact" : /college|choose|shortlist|compare/i.test(t) ? "/colleges" : /confirm|seat|allot|admission letter|result/i.test(t) ? "/notices" : "/registration";
export function StepsSection({ items, heading }: { items: SiteConfig["home"]["steps"]; heading: Heading }) {
  return (
    <Section id="process" title={heading.title} subtitle={heading.subtitle} alt>
      <ol className="hm-steps">
        {items.map((s, k) => (
          <li className="hm-step" key={s.title}>
            <Link href={stepHref(s.title)}>
              <span className="no" aria-hidden="true">{k + 1}</span>
              <span className="ib"><Icon n={s.icon} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Link>
          </li>
        ))}
      </ol>
      <p className="hm-vall"><Link className="btn reg" href="/registration" prefetch>Start Registration <Icon n="arrow" /></Link></p>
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

/* (l) Testimonials: single-row scroll-snap carousel + clickable Google rating badge */
const AV = ["#1a73e8", "#d93025", "#188038", "#e37400", "#9334e6"];
// TODO(owner): replace with the real Google Business profile / reviews URL (site settings); "#" keeps the badge inert until then.
const GOOGLE_PROFILE_URL = "#";
export function TestimonialsSection({ items, heading }: { items: Testimonial[]; heading: Heading }) {
  if (!items.length) return null;
  return (
    <Section id="testimonials" title={heading.title} subtitle={heading.subtitle}>
      <p className="hm-gr-w">
        <a className="hm-gr" href={GOOGLE_PROFILE_URL} target={GOOGLE_PROFILE_URL === "#" ? undefined : "_blank"} rel="noopener noreferrer" aria-label="Rated 4.9 out of 5 on Google. Read reviews">
          <Icon n="g" className="g" />
          <b>4.9</b>
          <span className="stars" aria-hidden="true">{[0, 1, 2, 3, 4].map((k) => <Icon key={k} n="star" className="f" />)}</span>
          <small>Google rating</small>
        </a>
      </p>
      <div className="hm-car" role="region" aria-label="Student reviews" tabIndex={0}>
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

/* (n) Social strip: official icons in official colours, no hover colour change */
const SOC_ICON: Record<string, string> = { facebook: "fb-b", instagram: "ig-b", linkedin: "in-b", youtube: "yt-b", medium: "md-b" };
export function SocialSection({ heading, social }: { heading: Heading; social: { name: string; url: string }[] }) {
  // Medium is not used; YouTube always shown (TODO(owner): set the real channel link in the site's social settings, this falls back to youtube.com).
  const links = social.filter((s) => !/medium/i.test(s.name));
  if (!links.some((s) => /youtube/i.test(s.name))) links.push({ name: "YouTube", url: "https://www.youtube.com/" });
  if (!links.length) return null;
  return (
    <Section id="social" title={heading.title} subtitle={heading.subtitle}>
      <div className="hm-soc">
        {links.map((s) => (
          <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer"><Icon n={SOC_ICON[s.name.toLowerCase()] ?? "chat"} />{s.name}</a>
        ))}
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

/* (p) Get in touch: head office (single for all sites), real map embed, two small QR codes, form (no timings: the footer has them) */
export function ContactSection({ site, office, options }: { site: SiteConfig; office: HeadOffice; options: EnquiryOptions }) {
  const h = site.home.contactHeading;
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(office.address)}&output=embed`;
  const wa = office.whatsapp.replace(/\D/g, "");
  const waQr = wa ? qrDataUri(`https://wa.me/${wa}`) : "";
  const vcard = ["BEGIN:VCARD", "VERSION:3.0", `FN:${site.name}`, `ORG:${site.name}`, office.phones[0] ? `TEL;TYPE=WORK:${office.phones[0].replace(/[^\d+]/g, "")}` : "", office.emails[0] ? `EMAIL:${office.emails[0]}` : "", `URL:https://${site.domain}`, "END:VCARD"].filter(Boolean).join("\n");
  const vcQr = qrDataUri(vcard);
  return (
    <Section id="contact" title={h.title} subtitle={h.subtitle}>
      <div className="hm-ct">
        <div className="hm-ctl">
          <div className="hm-cards">
            {office.phones.length > 0 && <div className="hm-kc"><span className="ib"><Icon n="phone" /></span><div><b>Call us</b>{office.phones.slice(0, 2).map((p) => <a key={p} href={tel(p)}>{p}</a>)}</div></div>}
            {office.emails.length > 0 && <div className="hm-kc"><span className="ib"><Icon n="mail" /></span><div><b>Email</b>{office.emails.slice(0, 2).map((p) => <a key={p} href={`mailto:${p}`}>{p}</a>)}</div></div>}
            <div className="hm-kc wide"><span className="ib"><Icon n="pin" /></span><div><b>{office.label}</b><span className="v">{office.address}</span></div></div>
          </div>
          <div className="hm-map">
            <iframe src={embed} title={`Map: ${office.label}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
          <div className="hm-qrs">
            {waQr && <figure><img src={waQr} alt="QR code: chat with us on WhatsApp" width={84} height={84} loading="lazy" /><figcaption>Scan to chat on WhatsApp</figcaption></figure>}
            {vcQr && <figure><img src={vcQr} alt="QR code: save our contact (vCard)" width={84} height={84} loading="lazy" /><figcaption>Scan to save contact</figcaption></figure>}
            <div className="hm-btns">
              <a className="btn ghost" href={office.mapUrl} target="_blank" rel="noopener noreferrer"><Icon n="pin" /> Open in Maps</a>
              <Link className="btn navy" href="/contact">All contact details</Link>
            </div>
          </div>
        </div>
        <div className="card hm-fc">
          <div className="fh">
            <span className="ib"><Icon n="mail" /></span>
            <div><h3 style={{ fontSize: 18 }}>Send a message</h3><small>We usually respond within one working day.</small></div>
          </div>
          <EnquiryForm siteKey={site.key} courses={site.enquiryCourses} courseGroups={options.courseGroups} cities={options.cities} source="Home Contact" submitLabel="Send" />
        </div>
      </div>
    </Section>
  );
}
