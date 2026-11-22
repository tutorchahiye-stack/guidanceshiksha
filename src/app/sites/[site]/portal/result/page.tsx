import type { SiteParams } from "@/lib/site";
import PortalShell from "@/components/pages/PortalShell";
import ResultLookup from "@/components/pages/ResultLookup";
import { EXAMS } from "@/data/exams";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/portal/result", "Result", "Check your result with your roll number. Results to be announced.");

export default async function ResultPage({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: "Result", path: "/portal/result" }])} />
      <PortalShell title="Result" subtitle="Results to be announced." label="Result">
        <ResultLookup testName={EXAMS[site.key].testName} />
      </PortalShell>
    </>
  );
}
