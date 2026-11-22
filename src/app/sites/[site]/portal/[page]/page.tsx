import { notFound } from "next/navigation";
import PortalShell from "@/components/pages/PortalShell";
import CtaBand from "@/components/pages/CtaBand";
import { Blocks } from "@/components/portal/exam/Blocks";
import { PORTAL_PAGES } from "@/components/portal/exam/content";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite } from "@/components/pages/meta";

export const revalidate = 3600;
type P = { params: Promise<{ site: string; page: string }> };

export async function generateMetadata({ params }: P) {
  const { site, page } = await params;
  const d = PORTAL_PAGES[page];
  return d ? pageMetadata(site, `/portal/${page}`, d.title, d.desc) : {};
}

export default async function PortalInfoPage({ params }: P) {
  const { site: key, page } = await params;
  const d = PORTAL_PAGES[page];
  if (!d) notFound();
  const site = await requireScholarshipSite(key);
  const e = EXAMS[site.key];
  const [primary, second] = d.cta ?? [];
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: d.title, path: `/portal/${page}` }])} />
      <PortalShell title={d.title} subtitle={e.testName} label={d.title}>
        <Blocks blocks={d.blocks(e)} testName={e.testName} siteName={site.name} />
        <CtaBand title="Need the next step?" text={d.desc} registerLabel={primary?.label ?? "Register Now"} registerHref={primary?.href ?? "/registration"} enquireHref={second?.href ?? "/contact"} />
      </PortalShell>
    </>
  );
}
