import PortalShell from "@/components/pages/PortalShell";
import MockTest from "@/components/pages/MockTest";
import { EXAMS } from "@/data/exams";
import { MOCK_MINUTES, MOCK_TESTS } from "@/data/mocktest";
import { JsonLd, breadcrumbLd, pageMetadata, requireScholarshipSite } from "@/components/pages/meta";

export const generateMetadata = () => pageMetadata("/portal/mock-test", "Mock Test", "Practise with a timed demo test and question palette.");

export default async function MockTestPage() {
  const site = await requireScholarshipSite();
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Examination Portal", path: "/portal" }, { name: "Mock Test", path: "/portal/mock-test" }])} />
      <PortalShell title="Mock Test" subtitle="Get used to the test interface before the real test." label="Mock Test">
        <MockTest siteKey={site.key} questions={MOCK_TESTS[site.key]} minutes={MOCK_MINUTES} testName={EXAMS[site.key].testName} />
      </PortalShell>
    </>
  );
}
