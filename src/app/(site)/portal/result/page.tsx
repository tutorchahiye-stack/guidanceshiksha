import PortalShell from "@/components/pages/PortalShell";
import ResultLookup from "@/components/pages/ResultLookup";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite } from "@/components/pages/meta";

export const generateMetadata = () => pageMetadata("/portal/result", "Result", "Check your result with your roll number. Results to be announced.");

export default async function ResultPage() {
  const site = await requireScholarshipSite();
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: "Result", path: "/portal/result" }])} />
      <PortalShell title="Result" subtitle="Results to be announced." label="Result">
        <ResultLookup testName={EXAMS[site.key].testName} />
      </PortalShell>
    </>
  );
}
