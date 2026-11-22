# Data layer (catalog, geo, imports)

Everything the sites show (menus, dropdowns, footer course lists, filters, SEO pages) is meant to come from the DB. Code constants
(`src/data/*`, `src/sites/*`) are seed data plus the static fallback used during `next build` / when the DB is unreachable.

## Table map (migration `0003_data_layer_v2`, additive + idempotent)
| Area | Tables |
|---|---|
| Geo | `states` -> `cities` (district/city, `region` delhi/ncr/other, `parent_id`, `aliases`) -> `areas`; `pincodes` (unique pincode + office) |
| Catalog | `departments`, `courses` (level, slug, `ipu_programme_code`, stream, duration), `course_categories`, `ipu_programme_codes`, `college_programmes` (+`course_id`, seats), `exams`, `exam_courses`, `college_exams` |
| Colleges | `colleges` + `city_id/state_id/area_id/pincode_id/pincode`, `ipu_code`, `logo_media_id` (old text columns kept) |
| Site controls | `site_settings` (+logo/icon keys, `address`, map embed/lat/lng, `office_hours`, `youtube_playlist_ids`, `catalog_scope`), `countdowns`, `legal_pages` + `legal_page_versions` |
| Media / content | `media_assets`, `posts` (+canonical_url, focus_keyword, schema_type, tags, noindex, scheduled_at, author_name; meta title/description = `seo_title`/`seo_description`) |
| Leads | `lead_drafts` (partial forms), `leads` (+`utm_*` columns, referrer, city/course/college ids, status `incomplete`) |
| Automation (tables only) | `outbox_events`, `message_templates`, `message_log` |
| Provenance | `import_runs` (one row per import, with stats); imported rows carry `source_url`, `fetched_at`, `import_run_id` |

Conventions: uuid pks, soft delete (`deleted_at`), partial unique indexes, RLS deny-all re-applied by the migration.
Loaders: `src/server/content/catalog.ts` (`getStates`, `getCities`, `getPincodeLookup`, `getDepartmentsScoped`, `getCoursesScoped`,
`getCountdowns`, `getLegalPage`, `getYoutubeVideos`) and `settings.ts` (`getSiteSettings` now returns branding, address, map, hours, playlists, catalogScope).
Cache tags: `site:<key>:countdowns|legal`, `global:geo`, `global:courses`.

## Commands (order matters on a fresh DB)
```
npm run db:migrate        # additive; safe on a populated DB
npm run db:seed           # fills missing rows only (never overwrites admin edits)
npm run db:import-geo     # states, Delhi + NCR districts/pincodes/Delhi areas (--scope all = whole India, ~157k rows)
npm run db:import-ipu     # IPU institutes, programmes, programme codes (re-run = re-sync; --refresh refetches, --hidden imports new colleges hidden)
```
Imports cache raw files in `.data/imports/` (gitignored), wait politely between requests, retry, and are idempotent.

## Sources
- IPU institutes + programmes: official list PDF linked from https://www.ipu.ac.in/affiliation_branch.php (session 2025-26), official
  labels from /all_programmes.php, programme (CET) codes from the /adm2026 admission notice titles (stored with the titles as evidence).
- Geo: India Post All India Pincode Directory (data.gov.in, needs captcha/API key) via the public GitHub republication
  `dropdevrahul/pincodes-india`. Delhi district names shown as "Central Delhi" etc.

## Known gaps
- The official institute PDF has no institution code, website, phone, email, established year or fee: those stay NULL.
- Imported colleges are `verified=false`; ~12 have no pincode in the source address and ~8 no resolvable city.
- A few PDF names/addresses are cut by the layout (e.g. long wrapped names); review rows from `import_runs.stats.nearMissesForReview`.
- Programme codes: only codes with a known label are stored; other codes seen on notices are listed in the run's gaps.
- Courses imported from the PDF use the official abbreviations (`B.Tech. (CSE)`); curated ones use long names: merge in admin later.
- B.Sc/M.Sc land in department "Other" (the static Department union has no Sciences). University schools (USICT ...) are not imported.
- `college_exams` is empty (no official exam-to-college source); `exam_courses` comes from the existing department -> exams mapping.
- IPU PGDM-type institutions outside the PDF (e.g. NIEC, LBSIM) are kept as they were and listed in the run stats.
