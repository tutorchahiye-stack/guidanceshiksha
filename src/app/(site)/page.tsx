import type { Metadata } from "next";
import { getLiveSite as getSite } from "@/lib/content";
import { HomeSections } from "@/components/home/HomeSections";
import { SiteJsonLd } from "@/components/seo/StructuredData";
import { buildMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSite();
  return buildMetadata({ site: s, path: "/", title: s.seo.title, description: s.seo.description, absoluteTitle: true, keywords: s.seo.keywords });
}

export default async function Home() {
  const site = await getSite();
  return (
    <>
      <SiteJsonLd site={site} />
      {/* The hero carousel only has slide titles (h2); the page's single h1 lives here. */}
      <h1 className="sr-only">{`${site.name}: ${site.tagline}`}</h1>
      <HomeSections site={site} />
    </>
  );
}
