import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLiveSiteByKey } from "@/lib/content";
import { getSiteByKey } from "@/lib/site";
import { articleLd, breadcrumbListLd, faqLd } from "@/lib/seo/jsonld";
import { absoluteUrl, buildMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Icon } from "@/components/ui/Icon";
import { getPost, getPosts } from "@/server/content/site-content";
import { getPostSeo } from "@/server/content/post-seo";
import { loadEnquiryOptions, loadHeadOffice } from "@/components/home/data";
import EnquiryForm from "./EnquiryForm";
import PostShare from "./PostShare";
import { fmtDate } from "./ui";
import { waLink } from "./meta";
import "@/styles/home.css";
import "@/styles/post.css";

export type PostKind = "news" | "blog";
type FaqBlock = { q: string; a: string };
type Block = { h?: string; p?: string[]; list?: string[]; faq?: FaqBlock[] };

const KIND_LABEL: Record<PostKind, string> = { news: "News", blog: "Blog" };

/** generateMetadata for /news/[slug] and /blog/[slug]: SEO fields from the DB (meta title/description, canonical, OG image, noindex). */
export async function postMetadata(siteKey: string, slug: string): Promise<Metadata> {
  const site = await getLiveSiteByKey(siteKey);
  const p = await getPost(site.key, slug);
  if (!p) return {};
  const seo = await getPostSeo(site.key, slug);
  const path = `/${p.type}/${p.slug}`;
  const m = await buildMetadata({
    site, path, title: seo.seoTitle || p.title, description: seo.seoDescription || p.excerpt, type: "article", publishedTime: p.date, modifiedTime: seo.updatedAt ?? p.date,
    noindex: seo.noindex, keywords: seo.tags.length ? seo.tags : undefined, image: seo.ogImage ? { url: seo.ogImage, alt: p.title } : `/news/${p.slug}/opengraph-image`,
  });
  if (seo.canonicalUrl && /^https?:\/\//.test(seo.canonicalUrl)) m.alternates = { ...m.alternates, canonical: seo.canonicalUrl };
  return m;
}

const slugId = (i: number) => `s${i + 1}`;

/** The article page (shared by /news/[slug] and /blog/[slug]). Static / ISR: no request-time APIs. */
export async function PostView({ siteKey, slug }: { siteKey: string; slug: string }) {
  const site = getSiteByKey(siteKey);
  const p = await getPost(site.key, slug);
  if (!p || !p.sites.includes(site.key)) notFound();
  const [seo, all, options, office] = await Promise.all([getPostSeo(site.key, slug), getPosts(site.key), loadEnquiryOptions(site.key), loadHeadOffice()]);
  const path = `/${p.type}/${p.slug}`;
  const url = seo.canonicalUrl || absoluteUrl(site, path);
  const blocks = p.body as Block[];
  const toc = blocks.map((b, i) => ({ h: b.h, id: slugId(i) })).filter((x): x is { h: string; id: string } => !!x.h);
  const faqs = blocks.flatMap((b) => b.faq ?? []).filter((f) => f.q && f.a);
  const related = all.filter((x) => x.slug !== p.slug && (x.category === p.category || x.type === p.type)).slice(0, 3);
  const latest = all.filter((x) => x.slug !== p.slug).slice(0, 3);
  const icon = `/brand/${site.key}_brand/${site.key}-icon.webp`;
  const wa = site.contact.whatsapp;
  const crumbs = [{ label: "Home", href: "/" }, { label: KIND_LABEL[p.type], href: `/${p.type}` }, { label: p.title }];
  const ld = articleLd(site, { path, title: seo.seoTitle || p.title, description: seo.seoDescription || p.excerpt, datePublished: p.date, dateModified: seo.updatedAt?.slice(0, 10), image: seo.ogImage, news: p.type === "news", section: p.category });
  const articleNode = {
    ...ld,
    ...(seo.schemaType && seo.schemaType !== "FAQPage" ? { "@type": seo.schemaType } : {}),
    ...(seo.tags.length ? { keywords: seo.tags.join(", ") } : {}),
    ...(seo.authorName ? { author: { "@type": "Person", name: seo.authorName } } : {}),
  };

  return (
    <>
      <JsonLd data={[articleNode, faqLd(faqs), breadcrumbListLd(site, [{ name: KIND_LABEL[p.type], path: `/${p.type}` }, { name: p.title, path }])]} />
      <div className="wrap" style={{ paddingTop: 14, paddingBottom: 36 }}>
        <Breadcrumb crumbs={crumbs} />
        <div className="hm-post" style={{ marginTop: 10 }}>
          <article className="hm-art">
            <div className="pv-cover">
              {seo.ogImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={seo.ogImage} alt={p.title} width={1200} height={525} fetchPriority="high" decoding="async" />
              ) : (
                <div className="pv-gen" role="img" aria-label={p.title}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={icon} alt="" width={56} height={56} />
                  <span className="pill">{p.category}</span>
                  <strong>{p.title}</strong>
                </div>
              )}
            </div>
            <div className="pv-head">
              <span className="pv-cat">{p.category}</span>
              <h1>{p.title}</h1>
              <p className="pv-by">
                {seo.authorName ? <span>By <b>{seo.authorName}</b></span> : <span>By <b>{site.name} Team</b></span>}
                <time dateTime={p.date}>{fmtDate(p.date)}</time>
                <span>{p.readMins} min read</span>
              </p>
            </div>
            {p.excerpt && <p style={{ fontSize: 18, lineHeight: 1.6, color: "#3b475d", marginBottom: 16 }}>{p.excerpt}</p>}
            {toc.length > 1 && (
              <details className="hm-toc" open>
                <summary>In this article</summary>
                <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.h}</a></li>)}</ol>
              </details>
            )}
            <div className="hm-body">
              {blocks.map((b, i) => (
                <section key={i} id={slugId(i)}>
                  {b.h && <h2>{b.h}</h2>}
                  {b.p?.map((t, j) => <p key={j}>{t}</p>)}
                  {b.list && <ul>{b.list.map((t) => <li key={t}>{t}</li>)}</ul>}
                </section>
              ))}
            </div>
            {faqs.length > 0 && (
              <section className="hm-faq" aria-labelledby="post-faq">
                <h2 id="post-faq">Frequently asked questions</h2>
                <div className="faq">{faqs.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
              </section>
            )}
            <p className="hm-note">This article is for general guidance only. Please verify dates, fees and rules with the official notification.</p>
            <PostShare url={url} title={p.title} />
            {seo.tags.length > 0 && <p className="hm-meta">{seo.tags.map((t) => <span className="tag" key={t}>#{t}</span>)}</p>}
            {related.length > 0 && (
              <section aria-labelledby="post-rel" style={{ marginTop: 26 }}>
                <h2 id="post-rel" style={{ fontSize: 22, marginBottom: 10 }}>Related articles</h2>
                <div className="pv-rel">
                  {related.map((r) => (
                    <div className="pv-rc" key={r.slug}>
                      <small>{fmtDate(r.date)} | {r.category}</small>
                      <Link href={`/${r.type}/${r.slug}`}>{r.title}</Link>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>

          <aside className="hm-side" aria-label="Enquiry and latest articles">
            <div id="post-enquiry">
              <EnquiryForm variant="short" heading="Talk to a counsellor" submitLabel="Request callback" courses={site.enquiryCourses} courseGroups={options.courseGroups} source={`Article Enquiry: ${p.slug}`} />
            </div>
            {latest.length > 0 && (
              <div className="card">
                <h3>Latest from the blog</h3>
                <ul className="hm-sn">
                  {latest.map((n) => (
                    <li key={n.slug}>
                      <Link href={`/${n.type}/${n.slug}`}>{n.title}</Link>
                      <small className="hm-small" style={{ display: "block" }}>{fmtDate(n.date)}</small>
                    </li>
                  ))}
                </ul>
                <p style={{ marginTop: 8 }}><Link className="vall" href="/blog">All articles <Icon n="arrow" /></Link></p>
              </div>
            )}
            <div className="card pv-help">
              <h3>Need help choosing?</h3>
              <p>Talk to a counsellor for free: shortlist by course, fee and exam score.</p>
              {wa && <a className="btn yel" href={waLink(wa, "Hello, I need help choosing a college.")} target="_blank" rel="noopener noreferrer"><Icon n="chat" />Chat on WhatsApp<span className="sr-only"> (opens in a new tab)</span></a>}
            </div>
          </aside>
        </div>
      </div>
      <div className="hm-cta">
        <a className="btn ghost" href={`tel:${(office.phones[0] ?? "").replace(/[^\d+]/g, "")}`}><Icon n="phone" /> Call</a>
        <a className="btn" href="#post-enquiry">Free counselling</a>
      </div>
    </>
  );
}
