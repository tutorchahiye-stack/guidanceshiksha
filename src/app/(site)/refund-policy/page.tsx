import LegalPage, { legalMetadata } from "@/components/pages/LegalPage";

export const generateMetadata = () => legalMetadata("refund-policy");

export default function Page() {
  return <LegalPage kind="refund-policy" />;
}
