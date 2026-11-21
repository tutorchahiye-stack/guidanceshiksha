# Assets & details needed from owner

Put files in `public/` with the exact names below (webp preferred, keep each under ~200 KB). Anything missing falls back to a text/gradient placeholder, so you can add them one by one.

## 1. Brand files (per site: guidance / jee / cuet)
| File | Size | Notes |
|---|---|---|
| `public/brand/<site>-logo.svg` (or .png) | wide, transparent bg | header + footer logo |
| `public/brand/<site>-logo-white.svg` | wide, transparent | for dark header/footer |
| `public/brand/<site>-icon.png` | 512x512 square, solid bg | favicon + app icon + Google result icon |
| `public/brand/<site>-og.png` | 1200x630 | default social-share (WhatsApp/Facebook/LinkedIn) image |

## 2. Hero banners (home slider) — `public/banners/`
Per site, 3 to 4 banners. Two versions each:
- Desktop: `<site>-banner-1-desktop.webp` — 1920x600 (keep text/people in the centre 1200px)
- Mobile: `<site>-banner-1-mobile.webp` — 800x1000 (portrait, text in upper 60%)
Mobile is most of your traffic: design mobile first.

Suggested banners:
- **Guidance Shiksha**: (1) "Admissions 2027 Open – IPU & Delhi-NCR Colleges" (2) "Free Admission Counselling" (3) "B.Tech / BBA / BCA / MBA / Law – Find your college" (4) "JEE & CUET Scholarship – up to ?% (only if true)"
- **JEE Scholarship**: (1) "JEE Scholarship Test 2026 – Register Now" (2) "B.Tech Admission + Scholarship" (3) "Free counselling by Guidance Shiksha"
- **CUET Scholarship**: (1) "CUET Scholarship Test 2026 – Register Now" (2) "UG Admission (BBA, BCA, B.Com, BA) + Scholarship" (3) "Free counselling by Guidance Shiksha"
The button (CTA) is drawn by the website on top, so leave a calm area for it at lower-left. Do not bake the phone number in (it changes in admin).

### ChatGPT prompt template (paste once per banner)
> Create a clean, modern education-admission web banner, flat vector style with real-looking Indian students, bright but professional colours (brand: <navy/orange for Guidance, ...>). Size: <1920x600 desktop | 800x1000 mobile>. Headline (large, readable): "<headline>". Sub-line: "<sub-line>". Leave empty space at the lower-left for a button. No logos of real colleges, no fake rating/rank claims, no tiny text. Export as high-quality image.
Then convert to webp (e.g. squoosh.app) and rename as above.

## 3. Participating institute logos — `public/institutes/<slug>.webp`
400x200, transparent or white background, logo centred with padding. Slug = the institute's slug (e.g. `mait-delhi.webp`). The list of institutes shown is in `src/sites/*.ts` -> `home.participatingInstitutes` (later editable from admin). Send me the confirmed partner list (name, city, website, logo) per site.

## 4. Optional but high-impact
- Counsellor / team photos (square 600x600) with names and designations.
- Real student testimonials with permission (name, course, college, photo, Google review link).
- Google Business Profile link + Google review rating/count (only real numbers).
- College photos (campus/gate) 1200x800 — only if you have rights.
- PDFs for Downloads: admission guide, brochure, fee sheet, scholarship T&C, syllabus (JEE/CUET).
- Founder/Managing Director photo + message for About.

## 5. Details I need (text)
- Final phone numbers / WhatsApp / emails per site; office address that should appear in header-footer and Google Map link; working hours.
- Social profile URLs for jee and cuet sites (Facebook, Instagram, YouTube, LinkedIn).
- Admission countdown final date per site; scholarship slabs, fee, test dates (JEE/CUET) — until given they show "To be announced".
- Google Analytics 4 ID, Meta Pixel ID, Search Console verification meta (per domain).
- Payment gateway choice (Razorpay recommended) + keys; SMS provider for OTP (MSG91 / Twilio) + DLT template; email sender (Resend) + sender domain.
- Supabase project (URL, DB connection strings, service-role key) and Vercel project access.
