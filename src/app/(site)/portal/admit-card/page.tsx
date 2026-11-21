import PortalShell from "@/components/pages/PortalShell";
import AdmitCard from "@/components/pages/AdmitCard";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite } from "@/components/pages/meta";

export const generateMetadata = () => pageMetadata("/portal/admit-card", "Admit Card", "Download your admit card with application number and date of birth.");

export default async function AdmitCardPage() {
  const site = await requireScholarshipSite();
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: "Admit Card", path: "/portal/admit-card" }])} />
      <PortalShell title="Admit Card" subtitle="Enter your application number and date of birth." label="Admit Card">
        <AdmitCard siteKey={site.key} siteName={site.name} testName={EXAMS[site.key].testName} />
      </PortalShell>
    </>
  );
}
