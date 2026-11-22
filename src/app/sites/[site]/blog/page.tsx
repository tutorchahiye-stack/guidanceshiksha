import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getPosts } from "@/server/content/site-content";
import PageShell from "@/components/pages/PageShell";
import NewsBrowser from "@/components/pages/NewsBrowser";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/blog", "Blog", "Practical guides on college admission, counselling, courses and scholarship tests.");

export default async function BlogPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const posts = (await getPosts(site.key, "blog")).map(({ slug, title, excerpt, date, category, type, readMins }) => ({ slug, title, excerpt, date, category, type, readMins }));
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Blog", path: "/blog" }])} />
      <PageShell title="Blog" subtitle="Practical guidance for students and parents." crumbs={crumbs({ label: "Blog" })}>
        <NewsBrowser posts={posts} hideFilter other={{ href: "/news", label: "Latest news" }} />
      </PageShell>
    </>
  );
}
