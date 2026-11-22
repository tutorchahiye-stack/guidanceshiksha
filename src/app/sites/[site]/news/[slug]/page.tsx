import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleJsonLd } from "@/components/seo/StructuredData";
import PageHero from "@/components/layout/PageHero";
import { SITE_KEYS, getSiteByKey, type SiteParams } from "@/lib/site";
import { getPost, staticPostSlugs } from "@/server/content/site-content";
import { JsonLd, breadcrumbLd, crumbs, fmtDate, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; slug: string }> };

// Bottom-up params (site + slug): an empty list for one parent would drop every page, so build the full site x slug set.
export function generateStaticParams() {
  return SITE_KEYS.flatMap((site) => staticPostSlugs(site).map((slug) => ({ site, slug })));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const site = getSiteByKey((await params).site);
  const p = await getPost(site.key, slug);
  if (!p) return {};
  return pageMetadata((await params).site, `/news/${p.slug}`, p.title, p.excerpt, { type: "article", publishedTime: p.date, modifiedTime: p.date });
}

export default async function PostPage({ params }: Params) {
  const { slug } = await params;
  const site = getSiteByKey((await params).site);
  const p = await getPost(site.key, slug);
  if (!p || !p.sites.includes(site.key)) notFound();

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "News", path: "/news" }, { name: p.title, path: `/news/${p.slug}` }])} />
      <ArticleJsonLd site={site} article={{ path: `/news/${p.slug}`, title: p.title, description: p.excerpt, datePublished: p.date, news: p.type === "news", section: p.category }} />
      <PageHero title={p.title} subtitle={`${p.category} · ${fmtDate(p.date)} · ${p.readMins} min read`} crumbs={crumbs({ label: "News", href: "/news" }, { label: "Article" })} />
      <article className={`${ui.section} max-w-3xl`}>
        {p.body.map((b, i) => (
          <section key={i} className="mb-6">
            {b.h && <h2 className={`${ui.h2} mb-3`}>{b.h}</h2>}
            <div className={ui.prose}>
              {b.p?.map((t, j) => <p key={j}>{t}</p>)}
              {b.list && <ul className="list-disc space-y-1 pl-5">{b.list.map((t) => <li key={t}>{t}</li>)}</ul>}
            </div>
          </section>
        ))}
        <p className="mt-8 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">This article is for general guidance only. Please verify dates, fees and rules with the official notification.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/news" className={ui.btnAlt}>All articles</Link>
          <Link href="/contact" className={ui.btn}>Talk to a counsellor</Link>
        </div>
      </article>
    </>
  );
}
