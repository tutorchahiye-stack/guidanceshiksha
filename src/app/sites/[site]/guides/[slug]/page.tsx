import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageShell from "@/components/pages/PageShell";
import { JsonLd, breadcrumbLd, crumbs, fmtDate, pageMetadata, siteUrl, ui } from "@/components/pages/meta";
import { SITE_KEYS, getSiteByKey, type SiteParams } from "@/lib/site";
import { GUIDES, getGuide } from "@/data/seo/guides";
import { slugOf } from "@/data/seo-landing";
import FaqBlock from "@/components/pages/landing/FaqBlock";
import LandingCta from "@/components/pages/landing/LandingCta";
import LinkGrid from "@/components/pages/landing/LinkGrid";
import PopularLinks from "@/components/pages/landing/PopularLinks";
import RichText from "@/components/pages/landing/RichText";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; slug: string }> };

export function generateStaticParams() {
  return SITE_KEYS.flatMap((site) => GUIDES.filter((g) => (g.sites as string[]).includes(site)).map((g) => ({ site, slug: g.slug })));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const site = getSiteByKey((await params).site);
  const g = getGuide(slug);
  if (!g || !g.sites.includes(site.key)) return { robots: { index: false, follow: true } };
  const m = await pageMetadata((await params).site, `/guides/${g.slug}`, g.title, g.description);
  return { ...m, openGraph: { ...(m.openGraph ?? {}), type: "article", publishedTime: g.published, modifiedTime: g.reviewed } as Metadata["openGraph"] };
}

export default async function GuidePage({ params }: Params) {
  const { slug } = await params;
  const site = getSiteByKey((await params).site);
  const g = getGuide(slug);
  if (!g || !g.sites.includes(site.key)) notFound();
  const path = `/guides/${g.slug}`;
  const toc = g.body.filter((b) => b.h).map((b) => ({ id: slugOf(b.h!), label: b.h! }));
  const guideSlugs = new Set(GUIDES.filter((x) => x.sites.includes(site.key)).map((x) => `/guides/${x.slug}`));
  // On sister sites the programmatic city/course pages do not exist, so those links render as plain text.
  const allow = (href: string) => (site.key === "guidance" ? true : !href.startsWith("/colleges/city") && !href.startsWith("/colleges/course") && (!href.startsWith("/guides/") || guideSlugs.has(href)));
  const more = GUIDES.filter((x) => x.slug !== g.slug && x.sites.includes(site.key)).slice(0, 6);

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Guides", path: "/guides" }, { name: g.short, path }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: g.title,
          description: g.description,
          datePublished: g.published,
          dateModified: g.reviewed,
          mainEntityOfPage: siteUrl(site, path),
          author: { "@type": "Organization", name: site.name },
          publisher: { "@type": "Organization", name: site.legalEntity },
        }}
      />
      <PageShell
        title={g.title}
        subtitle={`${g.category} · ${g.readMins} min read · Last reviewed ${fmtDate(g.reviewed)}`}
        crumbs={crumbs({ label: "Guides", href: "/guides" }, { label: g.short })}
      >
        <article className="max-w-3xl">
          <p className="mb-5 text-sm text-slate-600">By the {site.name} editorial team. Last reviewed {fmtDate(g.reviewed)}. General guidance only; verify dates and rules on the official notice.</p>

          {toc.length > 2 && (
            <nav aria-label="Table of contents" className="mb-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-bold text-[var(--navy,#0B2559)]">In this guide</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14.5px]">
                {toc.map((t) => (
                  <li key={t.id}><a href={`#${t.id}`} className="text-[var(--navy,#0B2559)] underline-offset-2 hover:underline [overflow-wrap:anywhere]">{t.label}</a></li>
                ))}
                <li><a href="#faq" className="text-[var(--navy,#0B2559)] underline-offset-2 hover:underline">Frequently asked questions</a></li>
              </ol>
            </nav>
          )}

          {g.body.map((b, i) => (
            <section key={i} className="mb-7" aria-labelledby={b.h ? slugOf(b.h) : undefined}>
              {b.h && <h2 id={slugOf(b.h)} className={`${ui.h2} mb-3 scroll-mt-24`}>{b.h}</h2>}
              <div className={ui.prose}>
                {b.p?.map((t, j) => <p key={j}><RichText text={t} allow={allow} /></p>)}
                {b.list && <ul className="list-disc space-y-1.5 pl-5">{b.list.map((t) => <li key={t}><RichText text={t} allow={allow} /></li>)}</ul>}
              </div>
            </section>
          ))}

          <FaqBlock items={g.faqs} allow={allow} />

          <p className="mt-8 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
            This guide is written by the {site.name} editorial team for general information and was last reviewed on {fmtDate(g.reviewed)}. Rules, dates and fees change every year, so please confirm them on the official notification. We are not the university and cannot guarantee admission. See also our <Link href="/news" className="font-semibold underline">latest news</Link> and <Link href="/notices" className="font-semibold underline">notices</Link>.
          </p>
        </article>

        <LandingCta
          title="Want personal help with your admission plan?"
          text="Share your course and city preferences. A counsellor will explain the process and help you prepare."
          courses={site.enquiryCourses}
          source={`Guide Page: ${g.slug}`}
        />
        <LinkGrid id="related" title="Related reading" items={[...g.related.filter((r) => allow(r.href)).map((r) => ({ label: r.label, href: r.href })), ...more.filter((m) => !g.related.some((r) => r.href === `/guides/${m.slug}`)).slice(0, 3).map((m) => ({ label: m.short, href: `/guides/${m.slug}` }))]} />
      </PageShell>
      <PopularLinks siteKey={site.key} showGuides={false} />
    </>
  );
}
