# Deployment guide

One GitHub repo -> one Vercel project -> three domains (`guidance-shiksha.in`, `jeescholarship.com`, `cuetscholarship.com`).

## How the site is served (read this first)

* `src/middleware.ts` resolves the site from the Host header and **rewrites** every public request to `/sites/<key><path>`
  (`guidance` | `jee` | `cuet`). The browser URL never changes. `src/app/sites/[site]/**` is the whole public tree and is its own root layout
  (`html`/`body`, fonts, theme variables, header/footer). `src/app/admin/layout.tsx` is a second root layout.
* Every public page is **statically generated per site (SSG) with ISR**: `revalidate` 900 s for notices, 3600 s for content pages, 86400 s for
  about/contact/legal. Vercel's CDN serves the HTML with `Cache-Control: s-maxage=...`; a cache hit runs no function. No `headers()`, `cookies()` or
  `searchParams` is read in the public tree. The colleges filter reads the URL on the client (`useSearchParams` inside Suspense; the default list is in the HTML).
* Admin edits call `revalidateContent()` (`src/server/content/revalidate.ts`): it invalidates the cache tags (`site:<key>:<entity>`, `global:<entity>`) that the
  `unstable_cache` loaders carry (they end up on the ISR pages), plus `revalidatePath` fallbacks for `/sites/<key>/...`. Changes appear within seconds, no deploy.
* If the database is unreachable while a page renders (for example during a build), the page falls back to the static config AND is marked to revalidate after
  60 s (`markDegraded()` in `src/server/content/cache.ts`), so a bad build never pins stale fallback data for an hour.
* Dynamic on purpose: `/admin/**` (cookie auth), `/api/**`, `/pay/mock` (`force-dynamic`), unknown URLs (branded 404), and the host-aware handlers `robots.txt`,
  `sitemap.xml`, `sitemap-chunks/*`, `llms.txt`, `manifest.webmanifest` (explicit `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`, `Vary: Host`).
* `/sites/*` is blocked from outside (404), so there is exactly one URL per page.
* Non-production hosts (`localhost`, `*.vercel.app`) may use `?site=jee|cuet|guidance` (sets a cookie) to pick a site; production hosts ignore it.
* "Production domains only" indexing is enforced by `X-Robots-Tag` (middleware, `next.config.mjs`) and `robots.txt`; the meta robots tag only reflects the deployment (`VERCEL_ENV`).

## (a) Where to host: recommendation

**Vercel for the app.** It supports ISR, tag revalidation (`unstable_cache` / `revalidateTag`), the Next image optimizer and Node serverless functions natively, which this
app depends on (`sharp` for brand images, `scrypt` password hashing, `postgres`, `ImageResponse`). Running on Cloudflare Workers through OpenNext is possible but riskier:
Node API gaps, `sharp` and native modules, bundle-size and CPU-time limits, and ISR/tag caches you would have to wire to KV/R2/D1 yourself.

**Use Cloudflare for DNS only**: registrar, DNS records set to **DNS only (grey cloud)** pointing at Vercel, email routing for the `info@...` addresses, and optionally R2 for
large downloads later. Do **not** proxy (orange cloud) the three domains through Cloudflare: it double-caches, breaks Vercel's purges, hides client IPs and interferes with certificates.

## (b) Step by step

1. **Repo**: push to GitHub (never commit `.env*`).
2. **Supabase**, region **ap-south-1 (Mumbai)**, which matches `vercel.json` `regions: ["bom1"]`. Keep RLS **enabled with no policies (deny-all)**: the app uses the
   server-side connection and the service-role key only, never an anon key in the browser. Create the two storage buckets named in the variables below.
3. **Vercel project**: import the repo.
   * Framework preset **Next.js**. Install `npm ci`. Build `next build` (default). Node **20.x or 22.x** (Settings > General).
   * Domains (Settings > Domains): add the three apex domains and their `www.` variants. The `www` -> apex 308 redirect already lives in `next.config.mjs`.
   * Environment variables (Production; also Preview if you test there). Values from `.env.example`:

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | Supabase **transaction pooler**, port **6543** (used by the running app and the build). |
| `DIRECT_URL` | Direct or session pooler, port 5432. Used only by `npm run db:migrate` from your machine. |
| `AUTH_SECRET` | 32+ random characters (`openssl rand -base64 48`). Required in production. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First super admin, read by `db:seed` only. Remove them afterwards. |
| `NEXT_PUBLIC_APP_URL` | Primary public URL, for example `https://guidance-shiksha.in`. |
| `ALLOWED_ORIGINS` | Extra origins allowed to POST to the API (the request host is always allowed). |
| `DEFAULT_SITE` | Optional, only for unknown hosts. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Storage access (server only). |
| `STORAGE_BUCKET_DOCUMENTS`, `STORAGE_BUCKET_PUBLIC` | Bucket names (private documents, public assets). |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email (verify the sending domain in Resend). |
| `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID` | OTP SMS. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payments (live keys in Production). Leave `PAYMENTS_ALLOW_MOCK` unset in production. |
| `CRON_SECRET` | Bearer token for cron routes. |
| `GA_MEASUREMENT_ID`, `GTM_ID`, `META_PIXEL_ID` (+ `_GUIDANCE` / `_JEE` / `_CUET` suffixes) | Fallbacks; normally set in admin > Settings. Analytics loads only on production domains after cookie consent. |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `FACEBOOK_DOMAIN_VERIFICATION` (+ per-site suffixes) | Search Console, Bing and Meta domain tags. |

4. **Migrations and seed (once, from your machine)** against Supabase, in this order:
   ```
   # .env.local holds DIRECT_URL (and DATABASE_URL) for Supabase
   npm run db:migrate
   npm run db:seed      # sites, roles, first admin (ADMIN_EMAIL / ADMIN_PASSWORD), default content
   ```
   Run `db:migrate` again before promoting any release that adds a migration.
5. **Deploy.** The build prerenders about 440 pages (3 sites x content pages). The database must be reachable from the build so pages bake real content (otherwise they render
   the static fallback and refresh after 60 s).
6. **Razorpay webhook**: Dashboard > Webhooks > `https://<primary domain>/api/payments/webhook` (for example `https://guidance-shiksha.in/api/payments/webhook`),
   events `payment.captured`, `payment.failed`, `order.paid`, secret = `RAZORPAY_WEBHOOK_SECRET`.
7. **DNS (Cloudflare, grey cloud / DNS only)** for each of the three domains: `A @ 76.76.21.21` and `CNAME www cname.vercel-dns.com` (use the exact values Vercel shows under
   Settings > Domains). Keep MX/TXT records for email routing. Wait until Vercel reports "Valid Configuration" and the certificate is issued.
8. **Post-deploy checklist** (all three domains):
   * `/` shows the right brand; `/sitemap.xml` lists only that domain's URLs; `/robots.txt` allows crawling and points to that sitemap; `/llms.txt` loads.
   * `curl -sI https://<domain>/colleges` shows `x-vercel-cache: HIT` on the second request; `https://<domain>/sites/guidance/about` is 404.
   * Open a page in a share debugger to check the OG image (`/opengraph-image`); check the favicon and apple icon.
   * Submit an enquiry form: the lead appears in admin > Leads. Register a test student, receive the OTP, upload a document.
   * `/admin/login` works. Edit a notice in admin and confirm the public page updates within seconds (tag revalidation).
   * Razorpay test payment (test keys on a Preview deployment first); confirm the webhook marks it paid.
   * Add each domain to Google Search Console (DNS TXT or the verification env var), submit `/sitemap.xml`; repeat in Bing Webmaster Tools.
   * `www.` redirects to the apex with a 308.

## (c) Cost and usage notes

* **Vercel Hobby is for non-commercial use only; use Pro for a business site** (per-seat plus usage with included quotas).
* What is billed, and how this setup keeps it low:
  * **Edge requests and CDN bandwidth**: public pages are cacheable HTML plus static JS/CSS and pre-optimised WebP images, so most requests are CDN hits.
  * **Function invocations and duration**: only `/api/*`, `/admin/*`, `/pay/mock`, the host-aware handlers when their cache expires, ISR regenerations and 404s for unknown URLs.
    Middleware runs per request but is very cheap. API calls are limited to forms, auth and payments.
  * **ISR reads/writes**: each regeneration is a write, each served entry a read. Long `revalidate` windows (1 h, 24 h for static pages) plus on-demand tags mean content refreshes
    when an admin saves, not on a short timer. Do not shorten `revalidate` without a reason.
  * **Image optimisation**: banners and logos are already WebP; remote Supabase images go through `next/image` and are cached for 30 days (`minimumCacheTTL`). Avoid huge originals.
  * **Regions**: functions are pinned to `bom1` (Mumbai) next to Supabase ap-south-1 to keep database round trips short.
* **Monitor** in Vercel > Usage and Observability: Edge Requests, Fast Data Transfer, Function Invocations and Duration, ISR Reads/Writes, Image Optimization transformations, build minutes.
  In Supabase: connections (pooler on 6543, one connection per lambda), egress, storage.
* **When to add Cloudflare in front later**: only if bandwidth or bot traffic dominates cost, or you need WAF and rate limiting. Then enable the proxy with a cache rule that respects origin
  `Cache-Control`, bypass `/api/*`, `/admin/*` and `/pay/*`, and purge through the Cloudflare API after admin edits (Vercel purges do not reach it). Until then stay DNS-only.
