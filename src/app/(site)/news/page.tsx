import { getSite } from "@/lib/site";
import { getPosts } from "@/server/content/site-content";
import PageShell from "@/components/pages/PageShell";
import NewsBrowser from "@/components/pages/NewsBrowser";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";

export const generateMetadata = () => pageMetadata("/news", "News & Blog", "Practical articles on college admission, counselling and scholarship tests.");

export default async function NewsPage() {
  const site = await getSite();
  const posts = (await getPosts(site.key)).map(({ slug, title, excerpt, date, category, type, readMins }) => ({ slug, title, excerpt, date, category, type, readMins }));
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "News & Blog", path: "/news" }])} />
      <PageShell title="News & Blog" subtitle="Practical guidance for students and parents." crumbs={crumbs({ label: "News & Blog" })}>
        <NewsBrowser posts={posts} />
      </PageShell>
    </>
  );
}
