# Security overview

## What is protected, and how
- **Every `/api/admin/**` route** goes through `route({ auth: "admin", permission })` (src/server/api/route.ts): signed session -> user still active and `token_version` unchanged -> RBAC permission per site -> row-level site check (`assertRowAccess`, `sites.includes`) on ids (no IDOR). CSRF: Origin/Referer/Sec-Fetch-Site check on every mutating request, cookies are `SameSite=Lax`.
- **Team/roles**: only Super Admins edit the permission matrix or other Super Admins. Other admins can only see/manage users who share a site with them, never a user with a stronger role, and can only grant roles whose permissions they hold themselves (no privilege escalation).
- **Passwords**: scrypt N=2^16, r=8, p=1, random salt, constant-time compare; old hashes are upgraded on next login. Policy (src/lib/password-policy.ts): admin min 10 chars, students min 8, letters + numbers, common-password list, no email/name/mobile inside. Show/hide eye toggle + strength hint on all password fields.
- **Login**: 5 wrong passwords lock the account for 15 min; unknown emails get the identical lock message (no account enumeration); per-IP (20/15 min) and per-identifier (30/h) throttles. Reset links: 256-bit random, stored as SHA-256, single use, 30 min (invite 3 days), older links die when a new one is issued or the password changes; the password change revokes all sessions (`token_version`).
- **Sessions**: JWT HS256 in `HttpOnly`, `SameSite=Lax`, `Secure` cookie (`__Host-` prefix in production). Admin: 2 h sliding idle timeout, 12 h absolute. Logout clears the cookie; password change/reset/disable/role change revoke every session.
- **Uploads**: size limits (4-5 MB), magic-byte sniffing (extension and declared MIME are not trusted), images re-encoded, SVG sanitised, random storage keys (no path traversal: keys are validated, directory escape is rejected). Served with `nosniff` and a sandbox CSP.
- **CSV import/export**: exports neutralise `= + - @` formulas; imports capped at 5000 rows / 1 MB.
- **Public APIs**: zod validation, honeypot, per-IP and per-mobile rate limits (leads, drafts, downloads, OTP, register, login, forgot-password), no PII in responses, JSON-LD escaped (`<` -> `<`). Optional Cloudflare Turnstile hook (src/server/api/captcha.ts).
- **Headers** (next.config.mjs): HSTS (2 y, includeSubDomains), nosniff, Referrer-Policy, Permissions-Policy, COOP, X-Frame-Options (DENY on admin), enforced CSP for `base-uri`, `object-src`, `frame-ancestors`, `form-action`, `upgrade-insecure-requests`; the full script/style/frame/connect policy is **report-only** (see risks). Admin and student APIs are `no-store`. No CORS headers are sent (APIs are same-origin only).

## Production checklist for the owner
1. Env vars: `AUTH_SECRET` (>= 32 random chars, never reuse dev), `DATABASE_URL` (pooled, port 6543) + `DIRECT_URL`, `NEXT_PUBLIC_APP_URL` (**required**: emailed reset links use it, never the Host header), `ALLOWED_ORIGINS` if you add domains, `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (storage), `RESEND_API_KEY`, `MSG91_*`, `RAZORPAY_KEY_ID/KEY_SECRET/WEBHOOK_SECRET`, `CRON_SECRET`. Leave `PAYMENTS_ALLOW_MOCK` unset. Optional: `TURNSTILE_SECRET_KEY` (+ `TURNSTILE_ENFORCE=1` once the widget is on the forms).
2. Apply migrations: `0004_perf_security_indexes.sql` (btree + pg_trgm indexes). Enable the `pg_trgm` extension in Supabase if the migration role cannot.
3. Database: keep Row Level Security deny-all (migration 0001), only the server connects. Set `ALTER ROLE <app role> SET statement_timeout = '15s'` and an idle-in-transaction timeout. Turn on Supabase daily backups + Point-in-Time Recovery; test a restore once a quarter.
4. Rotate the seeded admin password immediately; create named accounts per person; remove unused admins. Run a cron that calls `purgeRateLimits()` and deletes expired OTP/reset rows.
5. 2FA (recommended next step): enable 2FA on Supabase, Vercel, GitHub, the domain registrar and the email provider. For the admin panel add TOTP (otplib) on top of the password; until then keep passwords unique and long.
6. Monitoring: Vercel log drain / Sentry for 5xx, alert on spikes of `auth.login_failed` in the audit log (Admin > Audit), on 429s and on Razorpay webhook failures. Review the audit log weekly.
7. Set `NODE_ENV=production` (Secure + `__Host-` cookies) and serve only over HTTPS. Submit the domains to the HSTS preload list only when every subdomain is HTTPS.

## Remaining risks (honest list)
- **CSP script policy is still report-only** and allows `'unsafe-inline'`: Next.js inline scripts need nonces. Until nonces are wired, an XSS bug would not be stopped by CSP (output is escaped everywhere today). Review reports, then promote.
- **No 2FA** for admins; sessions are stateless JWTs (revocation relies on `token_version`; a stolen cookie works until idle timeout, 2 h).
- Student registration still says "already registered" for an existing verified mobile/email (account enumeration, a UX trade-off); OTP SMS can be abused for SMS-pumping within the per-IP/per-target limits: add Turnstile.
- Rate limits live in Postgres (fail open if the DB is down) and trust the platform IP header; behind an untrusted proxy `x-forwarded-for` can be spoofed.
- Lead/student searches use `ILIKE '%x%'` (index-backed only after migration 0004 and only on single columns); very large tables still run `count(*)` on each list page. Consider keyset pagination / estimated counts beyond ~1M rows.
- Uploaded SVG sanitising is regex based (defence in depth: sandbox CSP on delivery); prefer PNG/WebP where possible.
- Dependency vulnerabilities are not scanned: run `npm audit` and enable Dependabot.
