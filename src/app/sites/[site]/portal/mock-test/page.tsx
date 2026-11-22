import type { SiteParams } from "@/lib/site";
import PortalShell from "@/components/pages/PortalShell";
import MockTest from "@/components/pages/MockTest";
import { EXAMS } from "@/data/exams";
import { MOCK_MINUTES, MOCK_TESTS } from "@/data/mocktest";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/portal/mock-test", "Mock Test", "Practise with a timed demo test and question palette.");

export default async function MockTestPage({ params }: SiteParams) {
  const site = await requireScholarshipSite((await params).site);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: "Mock Test", path: "/portal/mock-test" }])} />
      <PortalShell title="Mock Test" subtitle="Get used to the test interface before the real test." label="Mock Test">
        <MockTest siteKey={site.key} questions={MOCK_TESTS[site.key]} minutes={MOCK_MINUTES} testName={EXAMS[site.key].testName} />
      </PortalShell>
    </>
  );
}
