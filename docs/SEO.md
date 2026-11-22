# Technical SEO and Core Web Vitals

One codebase serves three sites by host: `guidance-shiksha.in`, `jeescholarship.com`, `cuetscholarship.com`.
Every SEO surface below is site-aware. Public pages are static/ISR per site under `src/app/sites/[site]/` (middleware rewrites host -> `/sites/<key>/<path>`; see docs/DEPLOY.md); only robots.txt, sitemaps, llms.txt and manifest.webmanifest stay host-aware route handlers (resolved through `x-site`). Because the HTML is shared by every host, "production domains only" is enforced by `X-Robots-Tag` (middleware) and robots.txt; the meta robots tag only reflects the deployment (`VERCEL_ENV`).

## Keep the new domain separate from the old site

`guidanceshiksha.com` is a different, live site. This app never redirects to it, links it as canonical, or lists it in
`sameAs`/sitemaps. The host still resolves to the guidance site for rendering only (legacy entry in `src/lib/seo/hosts.ts`),
but it is treated as non-indexable (`Disallow: /`, `X-Robots-Tag: noindex`). Canonicals always point to `https://<site.domain>/...`
(the new domain). Contact e-mails that still use the old domain are plain contact data, not URLs.

## What is implemented

| Area | Where |
| --- | --- |
| Central metadata: title template per site, 150-160 char descriptions, clean canonical (query/hash/trailing slash stripped), OG (`en_IN`), Twitter `summary_large_image`, robots (`max-image-preview:large`), authors/publisher, hreflang `en-IN`, verification, theme-color, format-detection off | `src/lib/seo/metadata.ts` (`buildMetadata`), `src/components/pages/meta.tsx` (`pageMetadata` delegates), `src/app/sites/[site]/layout.tsx` |
| Hosts, indexing rules, private paths | `src/lib/seo/hosts.ts` |
| OG / Twitter images (1200x630, nodejs, no font fetch): site card + per-page for `colleges/[slug]`, `news/[slug]`, `exams/[slug]` | `src/app/sites/[site]/opengraph-image.tsx`, `twitter-image.tsx`, `src/lib/seo/brand.tsx`, `sites/[site]/*/[slug]/opengraph-image.tsx` |
| Icons / PWA: `icon` (32), `apple-icon` (180), `/icons/192`, `/icons/512`, `/icons/512-maskable`, `/favicon.ico`, `manifest.ts` | `src/app/sites/[site]/icon.tsx`, `apple-icon.tsx`, `icons/[size]/route.ts`, `favicon.ico/route.ts`; `src/app/manifest.webmanifest/route.ts` |
| robots.txt (site-aware; `Disallow: /` on non-production) | `src/app/robots.txt/route.ts` |
| Sitemap: static routes + DB colleges/exams/posts (`lastmod` = `updated_at`) + `getSeoLandingPaths()`; auto-split into `/sitemap-chunks/N.xml` above 5,000 URLs | `src/app/sitemap.xml/route.ts`, `sitemap-chunks/[id]/route.ts`, `src/lib/seo/sitemap-data.ts` |
| `/llms.txt` | `src/app/llms.txt/route.ts` |
| JSON-LD: Organization+EducationalOrganization, WebSite+SearchAction (home), BreadcrumbList, FAQPage, Article/NewsArticle, CollegeOrUniversity, ItemList, Course, Event (only with a real date) | `src/lib/seo/jsonld.ts`, `src/components/seo/*`; validate with `npx tsx scripts/check-jsonld.ts` |
| Analytics: GA4 + GTM + Meta Pixel, Consent Mode v2 defaults denied, loaded only after "Accept" in the cookie banner, `lazyOnload`; off on non-production hosts. `track()` in `src/lib/track.ts` unchanged | `src/components/seo/Analytics.tsx`, `AnalyticsLoader.tsx` |
| Headers: HSTS, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options, CSP **report-only** (GA/GTM/Pixel/Razorpay allowed), cache headers for `/brand`, `/banners`, `/institutes`; image formats avif/webp + Supabase remote patterns | `next.config.mjs` |
| Redirects: `www.<domain>` to apex (308), lower-case paths (308), trailing slash handled by Next, legacy `/examination`, `/application-procedure` kept | `next.config.mjs`, `src/middleware.ts` |
| Staging safety: only a production domain on `VERCEL_ENV=production` is indexable; everything else gets robots `Disallow: /`, `X-Robots-Tag: noindex`, meta robots noindex, no sitemap, no analytics | `hosts.ts`, `middleware.ts` (X-Robots-Tag), `next.config.mjs`, `robots.txt/route.ts` |
| On-page: single `h1` per page (home gets a visually hidden one), banner image has explicit width/height/sizes + eager/high priority for slide 1, skip link + landmarks exist | `sites/[site]/page.tsx`, `BannerSlider.tsx` |

Indexing rules: `/admin`, `/api`, `/registration`, `/pay`, `/portal` (hub), `/portal/admit-card|result|mock-test` are noindex and disallowed.
`/portal/syllabus` and `/portal/scholarship` are public content and stay indexable. Internal search (`?q=`) is `noindex, follow`;
filtered listing URLs (`?dept=`, `?group=`) canonicalise to the base path.

For new pages use `pageMetadata(path, title, description, opts?)` (or `buildMetadata` directly), add `BreadcrumbJsonLd`, and
`FaqJsonLd` wherever FAQs are visible. Pass `type: "article"` for posts.

### Branded images

Drop files into `public/brand/` to replace the generated art:
`guidance-og.png`, `jee-og.png`, `cuet-og.png` (1200x630) and `guidance-icon.png`, `jee-icon.png`, `cuet-icon.png` (square, 512px+).
Without them a mark (short name on an accent gradient) is generated.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `GOOGLE_SITE_VERIFICATION` | Search Console HTML-tag token (per-site override `GOOGLE_SITE_VERIFICATION_GUIDANCE/_JEE/_CUET`) |
| `BING_SITE_VERIFICATION` | Bing Webmaster `msvalidate.01` token (same per-site suffixes) |
| `GA_MEASUREMENT_ID`, `GTM_ID`, `META_PIXEL_ID` | Fallbacks when `site_settings.analytics` is empty (suffixes `_GUIDANCE/_JEE/_CUET` work). Use GTM **or** a direct GA4 tag, not both for the same property (double counting) |
| `ANALYTICS_ALLOW_NON_PROD=1` | Allow analytics on a preview deployment for testing |
| `VERCEL_ENV` | Set by Vercel. Only `production` is indexable |
| `SUPABASE_URL` | Adds an image `remotePattern`, CSP entry and `preconnect` |

## Launch checklist

1. Attach all three domains in Vercel (apex primary, `www` redirects automatically); confirm `VERCEL_ENV=production` on the production deployment.
2. Verify `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/manifest.webmanifest`, `/opengraph-image` on each domain; on a `*.vercel.app` URL confirm `Disallow: /` and the noindex header.
3. Google Search Console: add each domain as a Domain property (DNS) or URL-prefix with `GOOGLE_SITE_VERIFICATION`; submit `https://<domain>/sitemap.xml`. Bing Webmaster Tools: import from Search Console or add with `BING_SITE_VERIFICATION`; submit sitemaps.
4. GA4 property per site, optionally GTM container per site; put IDs in Admin > Settings (analytics). Test consent: nothing loads until "Accept".
5. Validate structured data: Rich Results Test and Schema Markup Validator on home, a college, an exam, a news article and FAQ. Check Search Console Enhancements after a week.
6. Google Business Profile for the Delhi offices; keep Name, Address, Phone identical to the Organization data and footer (NAP consistency) across profile, site, social pages and directories.
7. Before launch, fill real social links (`sameAs`), phone/email and confirm office hours (currently a TODO in `src/sites/guidance.ts`).
8. Check Core Web Vitals in PageSpeed Insights (mobile). Targets: LCP < 2.5 s, INP < 200 ms, CLS < 0.1. Upload real banner images (`/banners`, 1920x600 desktop and 800x1000 mobile, WebP) because the LCP element is the first banner.
9. Review CSP report-only violations in the browser console, then promote to an enforcing `Content-Security-Policy` (ideally with nonces).

## Backlinks from the old site without duplicate content

- Do not copy pages between the old and new domains and do not put `rel=canonical` on either pointing at the other. Each site is its own entity.
- Use contextual, descriptive cross-links only (for example "Delhi-NCR college directory" in the old site's footer or relevant articles linking to the matching new page). Use normal follow links where the old site genuinely endorses the new brand; a handful of relevant links beats sitewide footer links.
- Never 301 old URLs to the new domain unless the owner decides to migrate the old site (a separate project with a URL map).
- Keep content unique per domain. The colleges and exams directories share data across the three sites; the sitemap lists them on all three. If duplication shows up in Search Console (duplicate, Google chose different canonical), restrict the directory pages to the guidance site in `sitemap-data.ts` and keep the scholarship sites focused on their own tests.
- Other backlink sources: partner colleges (listed on Participating Institutes), local education directories, Google Business Profile, social profiles (already in `sameAs`).

## Notes and limits

- Test dates are "To be announced", so no `Event` schema is emitted (`testEventLd` returns null without a real start date).
- `site.home.countdown.date` is a placeholder in the static config and is never used in structured data.
- Search engines may ignore `max-image-preview` if images are blocked; images are not disallowed.
