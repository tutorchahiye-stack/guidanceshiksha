import type { SiteParams } from "@/lib/site";
import type { Metadata } from "next";
import { getLiveSiteByKey } from "@/lib/content";
import { HomeSections } from "@/components/home/HomeSections";
import { SiteJsonLd } from "@/components/seo/StructuredData";
import { buildMetadata } from "@/lib/seo/metadata";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const s = await getLiveSiteByKey((await params).site);
  return buildMetadata({ site: s, path: "/", title: s.seo.title, description: s.seo.description, absoluteTitle: true, keywords: s.seo.keywords });
}

export default async function Home({ params }: SiteParams) {
  const site = await getLiveSiteByKey((await params).site);
  return (
    <>
      <SiteJsonLd site={site} />
      {/* The hero carousel only has slide titles (h2); the page's single h1 lives here. */}
      <h1 className="sr-only">{`${site.name}: ${site.tagline}`}</h1>
      <HomeSections site={site} />
    </>
  );
}
