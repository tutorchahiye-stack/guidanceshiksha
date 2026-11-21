import type { ReactNode } from "react";
import { getLiveSite as getSite } from "@/lib/content";
import { IconSprite } from "@/components/ui/Icon";
import { EnquiryModal } from "@/components/ui/EnquiryModal";
import { BackToTop } from "@/components/ui/BackToTop";
import { ClientExtras } from "./ClientExtras";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { FloatingCTA } from "./FloatingCTA";

/** Public site chrome (header, footer, floating CTAs, enquiry modal). Used by src/app/(site)/layout.tsx. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const site = await getSite();
  return (
    <>
      <IconSprite />
      <a className="skip" href="#main">Skip to content</a>
      <Header site={site} />
      <main id="main">{children}</main>
      <Footer site={site} />
      <FloatingCTA site={site} />
      <EnquiryModal siteKey={site.key} courses={site.enquiryCourses} />
      <BackToTop />
      <ClientExtras siteKey={site.key} courses={site.enquiryCourses} />
    </>
  );
}
