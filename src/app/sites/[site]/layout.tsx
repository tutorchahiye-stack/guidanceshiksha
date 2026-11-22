import type { Metadata, Viewport } from "next";
import { preconnect } from "react-dom";
import { getLiveSiteByKey } from "@/lib/content";
import { SITE_KEYS, type SiteParams } from "@/lib/site";
import { inter, poppins } from "@/lib/fonts";
import { buildMetadata, siteOrigin, verificationFor, viewportFor } from "@/lib/seo/metadata";
import { AnalyticsLoader } from "@/components/seo/AnalyticsLoader";
import { SiteShell } from "@/components/layout/SiteShell";
import "@/app/globals.css";

/**
 * ROOT layout of the public tree. The middleware rewrites every public request to /sites/<key>/<path> (host -> key), so each
 * page is generated once per site (SSG + ISR) and cached per domain by the CDN. There is NO headers()/cookies() here.
 */
export const dynamicParams = false;
export function generateStaticParams() {
  return SITE_KEYS.map((site) => ({ site }));
}

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const s = await getLiveSiteByKey((await params).site);
  const base = await buildMetadata({ site: s, path: "/", title: s.seo.title, description: s.seo.description, absoluteTitle: true, keywords: s.seo.keywords });
  return {
    ...base,
    metadataBase: new URL(siteOrigin(s)),
    // Child pages pass plain titles; this template appends the brand. Pages whose title already has the brand use { absolute }.
    title: { default: s.seo.title, template: `%s | ${s.name}` },
    applicationName: s.name,
    category: "education",
    formatDetection: { telephone: false, email: false, address: false },
    verification: verificationFor(s),
    referrer: "strict-origin-when-cross-origin",
    // /manifest.webmanifest is a host-aware route handler at the app root (not rewritten).
    manifest: "/manifest.webmanifest",
    // Public URLs (rewritten by the middleware to /sites/<key>/icon etc.): never expose the internal /sites/<key> prefix.
    icons: { icon: [{ url: "/icon", sizes: "32x32", type: "image/png" }], apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }] },
  };
}

export async function generateViewport({ params }: SiteParams): Promise<Viewport> {
  return viewportFor(await getLiveSiteByKey((await params).site));
}

export default async function SiteRootLayout({ children, params }: SiteParams & { children: React.ReactNode }) {
  const s = await getLiveSiteByKey((await params).site);
  const t = s.theme;
  const vars = { "--navy": t.navy, "--navy-d": t.navyDark, "--red": t.accent, "--yel": t.accent2, "--bg": t.bg, ...(t.blue ? { "--blue": t.blue } : {}) } as React.CSSProperties;
  // Warm the connection to the image storage origin (banners, institute logos) when it is a remote one.
  try {
    if (process.env.SUPABASE_URL) preconnect(new URL(process.env.SUPABASE_URL).origin);
  } catch { /* invalid URL: skip */ }
  return (
    <html lang={s.lang ?? "en-IN"} className={`${inter.variable} ${poppins.variable}`} style={vars}>
      <body>
        <SiteShell site={s}>{children}</SiteShell>
        <AnalyticsLoader siteKey={s.key} />
      </body>
    </html>
  );
}
