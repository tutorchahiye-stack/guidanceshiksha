import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getPosts } from "@/server/content/site-content";
import PageShell from "@/components/pages/PageShell";
import NewsBrowser from "@/components/pages/NewsBrowser";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/news", "News", "Latest admission news, notices explained and counselling updates.");

export default async function NewsPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const posts = (await getPosts(site.key, "news")).map(({ slug, title, excerpt, date, category, type, readMins }) => ({ slug, title, excerpt, date, category, type, readMins }));
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "News", path: "/news" }])} />
      <PageShell title="News" subtitle="Admission updates explained in plain language." crumbs={crumbs({ label: "News" })}>
        <NewsBrowser posts={posts} hideFilter other={{ href: "/blog", label: "Read our blog" }} />
      </PageShell>
    </>
  );
}
