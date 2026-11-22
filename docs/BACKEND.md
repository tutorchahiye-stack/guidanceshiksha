# Backend (one database, one admin panel, three sites)

Stack: Next.js 15 route handlers + Drizzle ORM + PostgreSQL (Supabase in production, embedded PGlite locally).
All server code lives in `src/server/**`; SQL migrations in `drizzle/`; scripts in `scripts/`.

## Architecture

```
guidanceshiksha.com / guidanceshiksha.in  \
jeescholarship.com                          >-- one Vercel project -- middleware sets x-site --> route() --> services --> Drizzle --> Postgres
cuetscholarship.com                        /                                  |-> providers (storage, email, sms, payments)
```

- **Multi-tenancy**: every site-scoped row has `site_id`. Content tables use `site_id = NULL` for "all sites".
  Students are one shared identity (`students`) with a per-site registration (`student_site_profiles`).
- **Site resolution** (public routes): production host always wins (`HOST_TO_SITE` in `services/sites.ts`);
  otherwise the `x-site` header set by `src/middleware.ts`, then `?site=`, then `DEFAULT_SITE`.
- **Admin routes** are site-aware through `?site=<key|id>` (or `x-admin-site`): the user must hold the permission on that site.
- **No direct DB access from the browser.** All reads/writes go through route handlers using the server DB connection.

### Layout

| Path | Purpose |
|---|---|
| `db/schema.ts`, `db/enums.ts` | Tables, shared vocab (statuses, features, actions) |
| `db/client.ts` | `db`, `dbReady()`, `runMigrations()`, `Db/Tx` types (postgres-js or PGlite) |
| `auth/*` | admin + student auth, OTP, password reset, CSRF origin check, scrypt hashing |
| `rbac.ts`, `rbac-defaults.ts` | `can`, `requirePermission`, `scopeSites`, role matrix |
| `api/*` | `route()` wrapper, errors, audit, pagination, CSV, rate limit |
| `providers/*` | `storage`, `email`, `sms`, `payments` (real provider if env set, else mock) |
| `services/*` | `sites`, `leads`, `applications`, `payments` business logic |

## Tables

- **Tenancy/RBAC**: `sites`, `admin_users`, `roles`, `role_permissions`, `user_site_roles`
- **Students**: `students`, `student_site_profiles`, `otp_codes`, `password_reset_tokens`
- **Admissions**: `applications` (status workflow + `step_data` jsonb, `class10_status`/`class12_status` mirror `s10st`/`s12st`),
  `application_documents`, `payments`, `counters` (application/receipt number series)
- **Leads**: `leads`, `lead_notes` (notes + activity timeline)
- **Directory**: `colleges`, `college_programmes`, `departments`, `courses`, `course_categories`, `exams`
- **Content**: `notices`, `posts` (news/blog), `faqs`, `downloads`, `testimonials`, `banners`, `partner_institutes`, `site_settings`
- **Infra**: `audit_log`, `rate_limits`
- **Data layer v2** (geo, catalog, countdowns, legal, media, lead drafts, outbox): see `docs/DATA.md`

Conventions: snake_case, uuid pks, `timestamptz`, soft delete via `deleted_at` (filter `isNull(x.deletedAt)`), money in integer paise,
status values are `text` typed by unions in `db/enums.ts` (adding a status needs no migration).
Sessions are stateless signed JWTs; revoke with `admin_users.token_version` / `students.token_version`.

Application workflow: `new -> docs_pending -> verified -> payment_done -> admitted` (or `rejected`).
`changeApplicationStatus()` validates transitions; verifying an application that already has a paid payment jumps to `payment_done`.

## RBAC

`user -> user_site_roles(site, role) -> role_permissions(feature, action)`; `is_super_admin` bypasses everything.
Features: `leads students applications payments content colleges seo settings users audit`. Actions: `view create edit delete export`.
Names match `src/lib/rbac.ts` (UI) plus server-only `colleges`, `audit`, `export`. Defaults in `rbac-defaults.ts` (seeded, then DB is the source of truth).
Roles: Super Admin, Site Admin, Content Editor, Counsellor, Accounts, Viewer.

## Writing an API route

```ts
// src/app/api/admin/leads/route.ts
import { z } from "zod";
import { route, listQuery, pageWindow, pageMeta, paged, searchAny, where } from "@/server/api";
import { db, leads, inArray, isNull, desc, count } from "@/server/db";

export const GET = route(
  { auth: "admin", permission: { feature: "leads", action: "view" }, query: listQuery },
  async ({ query, sites }) => {
    const w = where(inArray(leads.siteId, sites), isNull(leads.deletedAt), searchAny([leads.name, leads.mobile], query.q));
    const [{ n }] = await db.select({ n: count() }).from(leads).where(w);
    const rows = await db.select().from(leads).where(w).orderBy(desc(leads.createdAt)).limit(pageWindow(query).limit).offset(pageWindow(query).offset);
    return paged(rows, pageMeta(query, n));
  },
);
```

Public form: `route({ body: z.object({...}), rateLimit: { key: "lead", limit: 5, windowSec: 600 } }, async ({ body, site, ip }) => createLead({ siteId: site.id, ...body, ip }))`.
Mutating admin routes should call `audit({ admin, ip, requestId }, { action, entity, entityId, before, after })`.
Always add `deleted_at IS NULL`, and filter by `ctx.sites` so users only see sites they may access.
Responses: `{ ok: true, data, meta? }` / `{ ok: false, error: { code, message, details? }, requestId }` with 400/401/403/404/409/429/500.

Login route sketch: `POST` with `route({ csrf: true, body, rateLimit }, async ({ body, ip }) => { const s = await loginAdmin(body.email, body.password, ip); return { name: s.name }; })`.
Files: `getStorageProvider()`; local signed URLs need a route `/api/files/[...path]` that calls `readLocalFile(bucket, key, exp, sig)`.
Mock payments need a dev page calling `mockCheckoutComplete(orderId)` then your verify route.

## Run locally (zero infrastructure)

```bash
npm install
npm run db:migrate     # creates ./.data/pglite and applies drizzle/*.sql
npm run db:seed        # sites, roles, super admin, colleges, content. Prints the dev admin password once.
npm run dev            # (owned by the UI team) /api routes use PGlite automatically
npm run db:smoke       # full backend self-test on an in-memory DB (59 checks)
npm run db:reset       # wipe local data + migrate + seed
```

After changing `src/server/db/schema.ts`: `npm run db:generate` (writes a new SQL file in `drizzle/`), commit it, then `npm run db:migrate`.
OTPs, emails and mock payments are printed to the server console; the OTP is also returned in API responses in dev only (`devCode`).
PGlite auto-applies migrations on first use (`dbReady()`, called by `route()`); with `DATABASE_URL` you must run `db:migrate`.

## Connect Supabase

1. Create a project (region closest to users, e.g. Mumbai). Save the DB password.
2. Settings > Database > Connection string: copy the **Transaction pooler** (port 6543) as `DATABASE_URL`
   and the **Direct/Session** string (port 5432) as `DIRECT_URL`. Use `?sslmode=require` if not already present.
3. Run migrations + seed from your machine against it:
   `DATABASE_URL=... DIRECT_URL=... ADMIN_EMAIL=you@x.com ADMIN_PASSWORD=... AUTH_SECRET=... npm run db:migrate && npm run db:seed`
   (use a `.env.local`; the scripts load `.env.local` / `.env`; add `NODE_ENV=production` for the production-safety checks).
4. Storage: create two buckets, `documents` (**private**) and `public-assets` (public). Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   (Settings > API; the service role key is server-only: never expose it to the browser or prefix it with `NEXT_PUBLIC_`).
5. **RLS**: migration `0001_rls_deny_all` enables Row Level Security on every table with no policies and revokes `anon`/`authenticated`,
   so the Supabase public REST/GraphQL API cannot read anything. The app connects as the database owner (bypasses RLS). `db:migrate`
   re-asserts RLS after each run so newly added tables are covered. Do not add permissive policies.
6. `prepare: false` is already set for the pooler. On Vercel the pool is 1 connection per instance.

## Vercel

- One Vercel project, add all three domains (`guidanceshiksha.com`, `guidanceshiksha.in`, `jeescholarship.com`, `cuetscholarship.com`, and `www.`); `src/middleware.ts` maps host to site.
- Environment variables (Production + Preview): `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`/`ADMIN_PASSWORD` (only needed when seeding), `SUPABASE_URL`,
  `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `MSG91_*`, `RAZORPAY_*`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`.
  Use a separate Supabase project (or schema) for Preview deployments.
- Migrations are **not** run on deploy. Run `npm run db:migrate` from CI or your machine before/after each release (additive migrations are safe in either order).
- Cron: `vercel.json` `crons` -> a route that checks `Authorization: Bearer $CRON_SECRET`; suggested jobs: purge `rate_limits` (`purgeRateLimits()`),
  fetch IPU/NTA notices, abandoned-payment reconciliation.
- Webhooks: Razorpay -> `https://<domain>/api/payments/webhook` (route with `csrf: false`; read the raw body with `req.text()`,
  `getPaymentGateway().verifyWebhook(raw, req.headers.get("x-razorpay-signature"))`, then `markPaymentPaid` / `markPaymentFailed`). Use one webhook domain
  (e.g. the guidance domain) and one `RAZORPAY_WEBHOOK_SECRET`.
- Serverless: function bodies are limited to ~4.5 MB; keep document uploads <= 2 MB (enforced) and consider Supabase signed upload URLs for larger files.

## Provider matrix

| Concern | Real (env) | Dev fallback |
|---|---|---|
| Database | `DATABASE_URL` (postgres-js, Supabase pooler) | PGlite in `.data/pglite` |
| Storage | `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | `.data/uploads` |
| Email | `RESEND_API_KEY` | console + `emailOutbox` |
| SMS/OTP | `MSG91_AUTH_KEY` + `MSG91_OTP_TEMPLATE_ID` (DLT template required in India) | console |
| Payments | `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` (+ webhook secret) | MockGateway (blocked in production unless `PAYMENTS_ALLOW_MOCK=1`) |

## Security checklist

- [ ] `AUTH_SECRET` set (32+ chars) in production; app refuses to start auth without it.
- [ ] Seeded super admin password changed / strong; `ADMIN_PASSWORD` removed from env after first seed.
- [ ] RLS enabled on all tables (migration 0001 + `db:migrate`); service role key only on the server.
- [ ] Cookies: `admin_session` / `student_session` are httpOnly, SameSite=Lax, Secure in production. Mutating routes use `route()` (origin check on by default).
- [ ] Passwords: scrypt with per-user salt; lockout after 5 failures (15 min) + per-IP rate limits; OTPs hashed (HMAC), 10 min expiry, 5 attempts, 30 s resend gap.
- [ ] Documents: private bucket, 2 MB, PDF/JPG/PNG with magic-byte check, random keys, short-lived signed URLs, never public.
- [ ] Every admin route: `auth: "admin"` + `permission` + filter by `ctx.sites`; exports require `export` action; sensitive changes audited.
- [ ] Payments: signature verified server side (client callback and webhook) before marking paid; confirmation is idempotent; amount comes from DB, never from the client.
- [ ] CSV exports neutralise spreadsheet formulas (`toCsv`).
- [ ] Real SMS and email providers configured before launch (mock providers only log).
- [ ] Add a CAPTCHA (e.g. Cloudflare Turnstile) on public lead/registration forms; rate limits alone do not stop bots.
- [ ] Backups: enable Supabase PITR/daily backups; test a restore.
