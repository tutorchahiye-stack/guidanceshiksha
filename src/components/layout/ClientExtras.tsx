"use client";
import dynamic from "next/dynamic";

/** Below-the-fold / deferred client widgets, code-split so they never block first paint. */
const LeadPopup = dynamic(() => import("@/components/ui/LeadPopup").then((m) => m.LeadPopup), { ssr: false });
const CookieBanner = dynamic(() => import("@/components/ui/CookieBanner").then((m) => m.CookieBanner), { ssr: false });

export function ClientExtras({ siteKey, courses }: { siteKey: string; courses: string[] }) {
  return (
    <>
      <LeadPopup siteKey={siteKey} courses={courses} />
      <CookieBanner />
    </>
  );
}
