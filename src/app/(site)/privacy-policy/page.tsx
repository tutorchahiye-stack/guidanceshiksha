import LegalPage, { legalMetadata } from "@/components/pages/LegalPage";

export const generateMetadata = () => legalMetadata("privacy-policy");

export default function Page() {
  return <LegalPage kind="privacy-policy" />;
}
