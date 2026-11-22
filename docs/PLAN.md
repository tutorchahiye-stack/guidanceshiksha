# Plan, inputs needed, vendors and budget (report)
Costs are approximate (verify at signup). INR at ~Rs 85/USD.

## 1. Workflow (phases, each run by parallel workers)
| Phase | What | Workers |
|---|---|---|
| P0 | Owner inputs (section 3) | owner |
| P1 | UI overhaul from changes-backlog.md: header/nav fix, home, colleges list + detail, courses, exams, JEE (engineering-only) and CUET (UG-only) variants, popups, mobile | Header/Nav, Home, Colleges+Detail, Courses+Exams, JEE/CUET variants, Registration redesign |
| P2 | Lead capture + CRM: draft leads, UTM, pipeline, tasks, assignment, referrals, dues, reports | Lead/CRM, Admin UX |
| P3 | Automation: event outbox, email, WhatsApp, receipt PDF, reminders, bulk broadcast, support tickets | Messaging, Tickets |
| P4 | SEO + analytics + social: Search Console, GA4, UTM, schema, YouTube playlist, content calendar | SEO/Growth |
| P5 | Security, performance, load test, backups, QA on 3 portals | Security/QA |
Competitor research (Shiksha, Collegedunia, Collegedekho, Getmyuni, Careers360) runs first and feeds P1/P4.

## 2. Decisions already made
- Host: Vercel (one project, 3 domains). Cloudflare for DNS only now; add Cloudflare WAF/bot protection later for exam-day traffic.
- One Postgres (Supabase, Mumbai). Move to Supabase Pro before real traffic.
- Automation by an outbox table + scheduled jobs (Vercel Cron) so every trigger (registration, payment, due, follow-up) is data-driven, not manual.
- Security note: "block copy / inspect" is not truly possible in a browser. We protect what matters instead: no secrets in client code, rate limits, bot protection, server-side checks, RLS deny-all, audit log. Right-click blocking is cosmetic and hurts SEO/UX, so skipped.

## 3. What I need from the owner (before P1 starts)
1. Original logos (3 sites) into public/brand/<site>_brand/ (names in changes-backlog.md).
2. Google Maps link for Guidance Shiksha, Dwarka Sector 11 office; confirm 2 phone numbers, 2 emails, office hours.
3. YouTube playlist ID(s) per site.
4. Confirmed partner institute list + logos (engineering list for JEE; UG list for CUET).
5. Countdown last-date per site; scholarship slabs, dates, fee (JEE/CUET).
6. Decisions: GST/refund wording (18% vs 10%), which refund policy is correct.
7. Accounts (owner creates, shares keys privately): WhatsApp Business API provider + Meta Business verification; SMS (MSG91) with DLT sender/templates; Resend (email) with domain verified; Razorpay; Google Search Console + GA4 + GTM; Sentry; later Meta/Google Ads accounts.
8. Social accounts to connect (Facebook/Instagram/YouTube/LinkedIn) and who approves posts.
9. Who are the team roles (counsellors, accounts, content) so I set RBAC and CRM stages.

## 4. Vendors and approx monthly cost
| Need | Pick | Approx cost |
|---|---|---|
| Hosting | Vercel Pro | $20/seat/month (+usage) ~ Rs 1,700 |
| Database + files | Supabase Pro | $25/month (+compute add-on later) ~ Rs 2,100 |
| Email | Resend (free 3k/mo, Pro 50k/mo) | $0 to $20 ~ Rs 0-1,700 |
| SMS OTP India | MSG91 | ~ Rs 0.15-0.25 per SMS (DLT registration needed) |
| WhatsApp API | Meta Cloud API via provider (Interakt / WATI / Gupshup / direct) | Meta per message approx: marketing ~Rs 0.85, utility/auth ~Rs 0.12; provider platform fee ~Rs 1,500-3,500/month |
| Payments | Razorpay | ~2% + GST per transaction (UPI often cheaper); no monthly fee |
| Error monitoring | Sentry | free tier, team plan ~$26/month |
| Analytics / Search Console | GA4, GSC, GTM | free |
| YouTube auto-playlist | YouTube RSS / Data API | free |
| DNS / WAF | Cloudflare | free (Pro $20/mo only if proxying) |
| Ads | Google / Meta | your ad budget (separate) |
Baseline fixed: about Rs 5,000-8,000/month. Variable: SMS + WhatsApp messages + payment fees + ads.
Cloudflare-only hosting is cheaper but riskier for this stack (Node APIs, image processing); not recommended now.

## 5. Roadmap beyond P5 (scale)
Admission CRM with call logs and SLA reminders, consultant/referral commissions, college-wise lead selling/forwarding, predictors (IPU rank/college), compare + shortlist, parent portal, multilingual (Hindi), search (Postgres FTS then Meilisearch), read replica + partitioning for leads/audit/payments, data warehouse view for analytics.
