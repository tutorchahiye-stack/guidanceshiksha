import LegalPage, { legalMetadata } from "@/components/pages/LegalPage";

export const generateMetadata = () => legalMetadata("terms-and-conditions");

export default function Page() {
  return <LegalPage kind="terms-and-conditions" />;
}
