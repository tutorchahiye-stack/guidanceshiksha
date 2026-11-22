import { getSiteByKey, type SiteParams } from "@/lib/site";
import type { Notice } from "@/lib/notices";
import { getNoticeGroups } from "@/server/content/notices";
import PageShell from "@/components/pages/PageShell";
import NoticeBoard, { type NoticeTab } from "@/components/pages/NoticeBoard";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 900s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 900;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/notices", "Notices & Updates", "Latest official GGSIPU (IPU) and NTA notices, plus our own admission updates.");

const SCHOLAR: Record<"jee" | "cuet", Notice[]> = {
  jee: [{ id: "jee-dates", title: "Registration dates, scholarship slabs and test date: To be announced on this website", date: "2026-11-01", source: "JEE Scholarship", url: "/registration", category: "Update" }],
  cuet: [{ id: "cuet-dates", title: "Registration dates, scholarship slabs and test date: To be announced on this website", date: "2026-11-01", source: "CUET Scholarship", url: "/registration", category: "Update" }],
};

export default async function NoticesPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const scholar = site.key !== "guidance";
  const extra = site.key === "guidance" ? [] : SCHOLAR[site.key];
  const { ipu, nta, own, live, ntaLive } = await getNoticeGroups(site.key, extra);

  const ipuTab: NoticeTab = {
    id: "ipu",
    label: "IPU Notices",
    items: ipu,
    note: `${live ? "Fetched from the official GGSIPU admission notices page and refreshed hourly." : "Live notices could not be loaded right now, so the key official links are shown."} Always confirm details on ipu.ac.in.`,
  };
  const tabs: NoticeTab[] = scholar
    ? [
        { id: "scholarship", label: "Scholarship Updates", items: own, note: `News and announcements from ${site.name}.` },
        { id: "nta", label: "NTA Notices", items: nta, note: `${ntaLive ? "Fetched from the official NTA website and refreshed hourly." : "Key official NTA links are shown."} NTA notices are for the national exam; this scholarship test is separate.` },
        ipuTab,
      ]
    : [
        { id: "admission", label: "Admission Notices", items: [...own, ...nta].sort((a, b) => b.date.localeCompare(a.date)), note: `Admission updates from ${site.name} and the NTA.` },
        ipuTab,
      ];

  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Notices", path: "/notices" }])} />
      <PageShell title="Notices & Updates" subtitle="Official notices and our updates in one place." crumbs={crumbs({ label: "Notices" })}>
        <NoticeBoard tabs={tabs} />
      </PageShell>
    </>
  );
}
