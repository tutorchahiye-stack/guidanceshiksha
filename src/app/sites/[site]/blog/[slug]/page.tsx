import { SITE_KEYS } from "@/lib/site";
import { staticPostSlugs } from "@/server/content/site-content";
import { PostView, postMetadata } from "@/components/pages/PostView";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

type Params = { params: Promise<{ site: string; slug: string }> };

// Bottom-up params (site + slug): an empty list for one parent would drop every page, so build the full site x slug set.
export function generateStaticParams() {
  return SITE_KEYS.flatMap((site) => staticPostSlugs(site).map((slug) => ({ site, slug })));
}

export async function generateMetadata({ params }: Params) {
  const { site, slug } = await params;
  return postMetadata(site, slug);
}

export default async function BlogPostPage({ params }: Params) {
  const { site, slug } = await params;
  return <PostView siteKey={site} slug={slug} />;
}
