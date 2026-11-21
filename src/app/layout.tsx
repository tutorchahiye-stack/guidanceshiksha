import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import { preconnect } from "react-dom";
import { getLiveSite as getSite } from "@/lib/content";
import { buildMetadata, siteOrigin, verificationFor, viewportFor } from "@/lib/seo/metadata";
import { AnalyticsLoader } from "@/components/seo/AnalyticsLoader";
import "./globals.css";

// next/font self-hosts these (no render-blocking third-party CSS); `swap` + automatic size-adjusted fallback avoid CLS.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-poppins", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSite();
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
  };
}

export async function generateViewport(): Promise<Viewport> {
  return viewportFor(await getSite());
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSite();
  const t = s.theme;
  const vars = { "--navy": t.navy, "--navy-d": t.navyDark, "--red": t.accent, "--yel": t.accent2, "--bg": t.bg, ...(t.blue ? { "--blue": t.blue } : {}) } as React.CSSProperties;
  // Warm the connection to the image storage origin (banners, institute logos) when it is a remote one.
  try {
    if (process.env.SUPABASE_URL) preconnect(new URL(process.env.SUPABASE_URL).origin);
  } catch { /* invalid URL: skip */ }
  return (
    <html lang={s.lang ?? "en-IN"} className={`${inter.variable} ${poppins.variable}`} style={vars}>
      <body>
        {children}
        <AnalyticsLoader siteKey={s.key} />
      </body>
    </html>
  );
}
