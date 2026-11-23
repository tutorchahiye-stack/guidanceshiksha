/** Production domains (apex). www.<domain> 308-redirects to the apex. The legacy guidanceshiksha.com is a separate live site: never touched here. */
const PROD_DOMAINS = ["guidanceshiksha.in", "jeescholarship.com", "cuetscholarship.com"];

const supabaseHost = (() => {
  try { return process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).hostname : null; } catch { return null; }
})();

const dev = process.env.NODE_ENV !== "production";

// 1) ENFORCED policy: directives that cannot break third-party scripts/analytics but close real attack classes
//    (clickjacking, <base>/<object> injection, form hijack, mixed content).
const enforcedCsp = [
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self' https://api.razorpay.com https://checkout.razorpay.com",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// 2) REPORT-ONLY full policy (script/style/frame/connect allow-lists). Next.js inlines hydration scripts, so 'unsafe-inline' stays
//    until nonces are wired in; 'unsafe-eval' is dev-only (React Refresh). Watch the reports, then promote this to enforcement.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://checkout.razorpay.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https:",
  "font-src 'self' data:",
  `connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://stats.g.doubleclick.net https://www.facebook.com https://connect.facebook.net https://api.razorpay.com https://lumberjack.razorpay.com https://*.supabase.co${supabaseHost ? ` https://${supabaseHost}` : ""}`,
  "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://www.googletagmanager.com https://www.youtube.com https://www.youtube-nocookie.com https://www.google.com https://maps.google.com https://www.facebook.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://api.razorpay.com https://checkout.razorpay.com",
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), interest-cohort=(), usb=(), bluetooth=(), serial=(), payment=(self \"https://checkout.razorpay.com\" \"https://api.razorpay.com\")" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // allow-popups: Razorpay / OAuth-style popups keep working while other sites cannot hold a window reference to ours
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Content-Security-Policy", value: enforcedCsp },
  { key: "Content-Security-Policy-Report-Only", value: csp },
];

// Admin + auth surfaces: never framed, never cached by browsers/CDNs/back-forward cache.
const adminHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const STATIC_CACHE = { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" };
const NOINDEX = { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" };

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Never ship source maps to browsers in production (they would expose server-adjacent source and comments).
  productionBrowserSourceMaps: false,
  compress: true,
  // DB drivers must stay out of the bundle (PGlite is WASM, postgres-js uses node net).
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // Generated brand images read public/brand/* at runtime; make sure those files ship with the serverless functions.
  outputFileTracingIncludes: { "/*": ["./public/brand/**/*"], "/**/*": ["./public/brand/**/*"] },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }] : []),
    ],
  },
  async redirects() {
    return PROD_DOMAINS.map((d) => ({
      source: "/:path*",
      has: [{ type: "host", value: `www.${d}` }],
      destination: `https://${d}/:path*`,
      permanent: true, // 308
    }));
  },
  async headers() {
    const rules = [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: adminHeaders },
      { source: "/api/admin/:path*", headers: adminHeaders },
      { source: "/api/student/:path*", headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }] },
      { source: "/brand/:path*", headers: [STATIC_CACHE] },
      { source: "/banners/:path*", headers: [STATIC_CACHE] },
      { source: "/institutes/:path*", headers: [STATIC_CACHE] },
      // Staging safety net: never index anything served from *.vercel.app / localhost (middleware also sets this for HTML).
      { source: "/:path*", has: [{ type: "host", value: ".*\\.vercel\\.app" }], headers: [NOINDEX] },
      { source: "/:path*", has: [{ type: "host", value: "localhost.*" }], headers: [NOINDEX] },
    ];
    // Any non-production Vercel deployment (preview / development) is noindex on every host.
    if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") rules.push({ source: "/:path*", headers: [NOINDEX] });
    return rules;
  },
};
export default config;
