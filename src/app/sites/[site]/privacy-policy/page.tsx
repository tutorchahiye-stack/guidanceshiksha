import type { SiteParams } from "@/lib/site";
import LegalPage, { legalMetadata } from "@/components/pages/LegalPage";

/** ISR: static per site, regenerated at most every 86400s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 86400;

export const generateMetadata = async ({ params }: SiteParams) =>
  legalMetadata((await params).site, "privacy-policy");

export default async function Page({ params }: SiteParams) {
  return <LegalPage kind="privacy-policy" siteKey={(await params).site} />;
}
