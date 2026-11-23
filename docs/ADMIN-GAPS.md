# Admin gaps: public website vs admin control

Audit of what a visitor sees on the three sites (guidance / jee / cuet) and which admin screen controls it.
Status: **full** = everything visible can be changed in admin and goes live on save; **partial** = some of it; **missing** = only a code change can edit it.
Based on reading the code (`src/app/sites/[site]`, `src/sites/*.ts`, `src/components/admin`, `src/app/api/admin`) and live API tests on localhost. Items marked (code-only) live in `src/sites/*.ts` or `src/data/*.ts`.

## Public element -> admin screen -> status

| Public element | Admin screen | Status |
| --- | --- | --- |
| Home: banners / hero slider | Content > Banners | full |
| Home: countdown (target date, label, text) | Countdowns, and Site settings countdown fields | full |
| Home: notice board + ticker items | Blog & notices > Notices (pin, hide, source tab). Ticker links are derived from notices | full |
| Home: stats, "why us", steps, section headings, hero copy | none (code-only, `src/sites/*.ts`) | missing |
| Home: testimonials | Content > Testimonials | full |
| Home: partner institutes strip | Content > Partner institutes, Institutes | full |
| Home: popular courses / departments cards | Courses (departments, categories, order) | partial (card copy is code-only) |
| Colleges list + filters + search chips | Colleges (CRUD, CSV import/export, featured, hidden, verified, order) | full |
| Popular / featured colleges | Colleges > "featured" flag + sort order | full |
| College detail page body (about, highlights, programmes, fees, contact, logo) | Colleges editor | full |
| College page title / description / share image | **SEO > Pages > Colleges** (new) | full (was missing) |
| Courses list + course pages | Courses (programmes, categories) | full |
| Course page SEO | **SEO > Pages > Courses** (new) | full (was missing) |
| Exams list + exam pages (about, eligibility, pattern, documents, related) | Exams | full |
| Exam page SEO | **SEO > Pages > Exams** (new) | full (was missing) |
| Geo (cities / states / pincodes) used by filters | Locations | full |
| Notices page + notice detail | Blog & notices > Notices | full |
| News, blog, guides posts | Blog & notices > Blog and news (block editor, SEO tab, schedule, status) | full (see section "Blog" below) |
| FAQ page + FAQ schema | Content > FAQs | full |
| Downloads page | Content > Downloads | full |
| Legal pages (privacy, terms, refund, disclaimer) with versions | Legal | full |
| Scholarships page (jee / cuet) | Banners + countdown + partner institutes; page copy is code-only | partial |
| Benefits / eligibility / syllabus / participating institutes pages | partner institutes only; copy is code-only | partial |
| About page (headline, paragraphs, highlights, image) | none (code-only `about` in `src/sites/*.ts`) | missing |
| Contact page: phones, emails, WhatsApp, address, map, hours, social | Site > Contact | full |
| Footer: contact block, social, offices | Site > Contact | full |
| Footer: programme links | derived from Courses catalog | full (automatic) |
| Footer / header: logo, icon, favicon, OG image | Site > Branding | full |
| Main menu (mega menu) | derived from Courses/Exams/Colleges + `catalogScope` (Site scope); static link groups are code-only | partial |
| Admission, process, instructions, fee-structure pages | none (code-only text) | missing |
| Portal pages (admit card, result, mock test) | none; private pages, noindex | missing (low priority) |
| Registration fee shown on site | Settings / Payments | full |
| Site title, description, keywords, verification tags | Site > SEO and tracking | full |
| GA4 / GTM / Meta Pixel IDs | Site > SEO and tracking | full |
| **Per-page title / description / canonical / noindex / OG image / keywords** | **SEO > Pages** (new) | full |
| **Title template, default share image, extra robots rules, JSON-LD on/off** | **SEO > Defaults** (new) | full |
| **301/302 redirects (+ wildcard, CSV import/export)** | **SEO > Redirects** (new, honoured by middleware) | full |
| **Broken links people hit (404)** | **SEO > Missing pages** (new) | full |
| **sitemap.xml / robots.txt preview, submit links** | **SEO > Sitemap and robots** (new) | full |
| **Live page audit: title, H1, alt text, links, JSON-LD** | **SEO > Check a page** (new, also inside every page editor) | full |
| Post SEO (title, description, canonical, OG, schema type, noindex, focus keyword, score) | Post editor > SEO tab | full |
| Languages / hreflang | none (site is en-IN only) | n/a |
| Image library | Media | full |
| Leads, students, applications, payments | their own screens | out of scope here |

## Blog / notices: what the editor has

Already there: block editor (headings, lists, quotes, images, FAQ, tables), featured image + alt text, excerpt, slug with uniqueness check, categories (free text + suggestions), tags, author name, status draft / scheduled / published / archived, scheduled date, read time (auto), "show on" one site or all sites, SEO tab (meta title and description with counters, canonical, OG image, schema type, noindex, focus keyword, 16-point checklist and score, Google preview), bulk publish / unpublish / archive / delete, CSV export.

Added in this round: **Preview** (private page for drafts, admin login required), **Duplicate as draft** (same site or copied to another site, unique slug), **Import CSV** (drafts, skips existing slugs), "Open on the website" link.

Still missing (honest list): related-posts picker (no column; needs a migration for `related_slugs`), true multi-site subset (a post belongs to one site or all; copy covers "several"), category management screen (categories are free text), author profiles (name only), revision history, a signed shareable preview link for people without an admin login.

## Recommendations (priority order)

1. **Make home, about, admission and scholarship copy editable** (biggest remaining gap). Add a `site_pages` store (or JSON in `site_settings.extra`) with a block editor per page, rendered by the existing page components with the code text as fallback. Needs a design decision on the block model.
2. **Add a SEO column to the colleges / courses / exams editors** (summary of the override with a link into SEO > Pages). The data path exists (override by path); this only adds the shortcut.
3. **Related posts + categories screen** (needs a small migration).
4. **Signed preview links** for drafts so a reviewer without an admin account can approve a post.
5. **Menu and footer link editor** for the static link groups (today: code only).
6. **Move redirects, page SEO and the 404 log to real tables** when volume grows. They live in `site_settings.extra.seoCentre` (no migration needed) which is fine up to roughly 2,000 redirects and a few hundred custom pages per site; the 404 log uses the `counters` table (`404:<path>` rows).
7. Search Console / Bing: "ping" is now only a submit-once link (Google retired the ping URL); consider IndexNow for instant Bing/Yandex updates.

## How the new SEO system works

- Storage: `site_settings.extra.seoCentre` per site (`defaults`, `pages` keyed by path, `redirects`). Code: `src/server/content/seo-config.ts`.
- Public use: `buildMetadata()` (all pages go through it) merges the per-path override, title template and default OG image; `JsonLd` drops switched-off types; `robots.txt` adds extra Disallow lines; `sitemap.xml` skips pages marked noindex. Cached with tag `site:<key>:settings`; every save calls `revalidateContent("settings", site)`.
- Redirects: `src/middleware.ts` loads rules from `/api/redirects?s=<site>` (CDN cache 60 s) and keeps them in memory per isolate; the first request waits at most 1.5 s, later requests never wait. Redirects apply to all hosts and keep the query string.
- 404 log: the site 404 page sends a beacon (`/api/public/log-404`, rate limited) so only real browsers are counted.
- Permissions: `seo:view` to read, `seo:edit` to change.
