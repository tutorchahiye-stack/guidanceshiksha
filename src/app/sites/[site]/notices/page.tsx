import { getSiteByKey, type SiteParams } from "@/lib/site";
import PageHero from "@/components/layout/PageHero";
import NoticeAside from "@/components/pages/NoticeAside";
import "@/styles/pages.css";
import NoticeBoard, { type NoticeTab } from "@/components/pages/NoticeBoard";
import { loadNoticeTabs } from "@/components/home/data";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 900s and on demand when the admin edits content (revalidateContent tags). The ?tab= deep link is handled on the client. */
export const revalidate = 900;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/notices", "Notices & Updates", "Latest official GGSIPU (IPU) and NTA notices, plus our own admission updates.");

export default async function NoticesPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const tabs: NoticeTab[] = (await loadNoticeTabs(site.key, site.name)).map((t) => ({ id: t.id, label: t.label, items: t.items, by: t.by, note: t.note }));
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Notices", path: "/notices" }])} />
      <PageHero title="Notices & Updates" subtitle="Official notices and our updates in one place." crumbs={crumbs({ label: "Notices" })} />
      <div className="pw">
        <NoticeBoard tabs={tabs} aside={<NoticeAside site={site} />} />
      </div>
    </>
  );
}
