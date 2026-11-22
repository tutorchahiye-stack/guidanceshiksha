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
import { getNotices } from "@/server/content/notices";
import { loadEnquiryOptions, loadHeadOffice } from "@/components/home/data";
import EnquiryForm from "./EnquiryForm";
import PostShare from "./PostShare";
import { fmtDate } from "./ui";
import "@/styles/home.css";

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
  const [seo, all, notices, options, office] = await Promise.all([getPostSeo(site.key, slug), getPosts(site.key), getNotices(site.key, 5), loadEnquiryOptions(site.key), loadHeadOffice()]);
  const path = `/${p.type}/${p.slug}`;
  const url = seo.canonicalUrl || absoluteUrl(site, path);
  const blocks = p.body as Block[];
  const toc = blocks.map((b, i) => ({ h: b.h, id: slugId(i) })).filter((x): x is { h: string; id: string } => !!x.h);
  const faqs = blocks.flatMap((b) => b.faq ?? []).filter((f) => f.q && f.a);
  const related = all.filter((x) => x.slug !== p.slug && (x.category === p.category || x.type === p.type)).slice(0, 3);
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
            <p className="hm-meta"><span className="tag">{p.category}</span><span className="tag">{KIND_LABEL[p.type]}</span></p>
            <h1>{p.title}</h1>
            <p className="hm-meta">
              <time dateTime={p.date}>{fmtDate(p.date)}</time>
              <span>{p.readMins} min read</span>
              {seo.authorName && <span>By {seo.authorName}</span>}
            </p>
            {seo.ogImage && (
              <div className="hm-feat">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={seo.ogImage} alt={p.title} width={1200} height={675} fetchPriority="high" decoding="async" />
              </div>
            )}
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
                <div className="hm-rel">
                  {related.map((r) => (
                    <div className="hm-rc" key={r.slug}>
                      <small>{fmtDate(r.date)} | {r.category}</small>
                      <Link href={`/${r.type}/${r.slug}`}>{r.title}</Link>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>

          <aside className="hm-side" aria-label="Enquiry and latest notices">
            <div id="post-enquiry">
              <EnquiryForm variant="short" heading="Talk to a counsellor" submitLabel="Request callback" courses={site.enquiryCourses} courseGroups={options.courseGroups} source={`Article Enquiry: ${p.slug}`} />
            </div>
            {notices.length > 0 && (
              <div className="card">
                <h3>Latest notices</h3>
                <ul className="hm-sn">
                  {notices.map((n) => (
                    <li key={n.id}>
                      {/^https?:/.test(n.url) ? <a href={n.url} target="_blank" rel="noopener noreferrer">{n.title}</a> : <Link href={n.url}>{n.title}</Link>}
                      <small className="hm-small" style={{ display: "block" }}>{n.source} | {fmtDate(n.date)}</small>
                    </li>
                  ))}
                </ul>
                <p style={{ marginTop: 8 }}><Link className="vall" href="/notices">All notices <Icon n="arrow" /></Link></p>
              </div>
            )}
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
