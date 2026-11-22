import type { ReactNode } from "react";
import type { SiteConfig } from "@/sites/types";
import { IconSprite } from "@/components/ui/Icon";
import { EnquiryModal } from "@/components/ui/EnquiryModal";
import { BackToTop } from "@/components/ui/BackToTop";
import { ClientExtras } from "./ClientExtras";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { SiteSearch } from "./SiteSearch";
import { FloatingCTA } from "./FloatingCTA";
import { getChromeData } from "./chrome-data";

/** Public site chrome (header, footer, floating CTAs, enquiry modal). Rendered by the site root layout (src/app/sites/[site]/layout.tsx) with the site resolved from the route param. */
export async function SiteShell({ site, children }: { site: SiteConfig; children: ReactNode }) {
  const chrome = await getChromeData(site);
  return (
    <>
      <IconSprite />
      <a className="skip" href="#main">Skip to content</a>
      <Header site={site} nav={chrome.nav} />
      <SiteSearch siteKey={site.key} />
      <main id="main">{children}</main>
      <Footer site={site} data={chrome} />
      <FloatingCTA site={site} />
      <EnquiryModal siteKey={site.key} courses={site.enquiryCourses} />
      <BackToTop />
      <ClientExtras siteKey={site.key} courses={site.enquiryCourses} />
    </>
  );
}
