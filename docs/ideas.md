# Ideas: Guidance Shiksha + Scholarship Sites

Research basis: Allen ASAT, Aakash ANTHE, PW SAT/NSAT, Careers360 and Collegedunia IPU/JAC predictors, plus general patterns on Shiksha/Collegedunia/Collegedekho/Getmyuni (listing pages there returned 403, so their features are from search snippets and prior knowledge; re-verify before copying).

## What comparables do (observed)
- Allen ASAT: hero "up to 90% scholarship", trust logo strip, 2 benefits, syllabus/pattern download buttons, 4-5 step registration, FAQ (attempt limit, eligibility), topper testimonials with AIR, "Request a call back" + "Book a demo".
- Aakash ANTHE: nav = Scholarship & Awards, Syllabus, Exam Center, Sample Papers, Mock Test (login-gated), Downloads, FAQs, Login; banner carousel; results via app (app-install CTA).
- PW SAT/NSAT: free registration, online or offline mode, admit card via mobile number, results 1 day (online) / 5 days (offline), results pushed on WhatsApp/call/push.
- Careers360/Collegedunia: IPU/JAC college predictor (inputs: rank, category, Delhi/Outside Delhi, quota; output: list with disclaimer that it is not final), cutoffs, reviews, placements; paid counselling bundle on Careers360.
- Shiksha/Collegedunia/Collegedekho: filters, Compare, Shortlist, Download Brochure, "Apply Now", Ask-a-question, counsellor chat, login-gated downloads (gate = lead capture).

## 1. Guidance Shiksha (admission consultancy) - priority order
1. Hero with one primary CTA "Free Counselling" + WhatsApp button; 3-field form (name, mobile, course).
2. Sticky bottom bar on mobile: Call | WhatsApp | Free Counselling.
3. IPU/Delhi-NCR college directory: card grid, filter by course/fee/type, "Get Fees & Brochure" per card (lead gate).
4. College detail pages: fees, courses, eligibility, cutoffs, placements (only sourced figures), "Talk to counsellor".
5. IPU college predictor (rank + category + Delhi/Outside + quota -> list with "not final" note); result gated by mobile number.
6. Fee/ROI calculator (course, college, years -> total cost) with "get exact fee structure" CTA.
7. Compare colleges (2-3) side by side; saved shortlist (localStorage) with "Send my shortlist to counsellor".
8. Admission process timeline: IPU CET/JEE Main/JAC Delhi/CUET, dates, documents checklist (downloadable after lead).
9. Courses hub: B.Tech, BBA, BCA, MBA, B.Com, Law, Nursing, Pharmacy, each with its own landing page (ad-ready).
10. Counsellor profiles (real names/photos), real student stories with consent, Google reviews widget.
11. Blog/news: exam notices, cutoffs, counselling dates (SEO traffic feeder).
12. FAQ with schema markup; "Book a call slot" picker (morning/afternoon/evening).
13. Cross-links to jeescholarship.com and cuetscholarship.com ("Take the scholarship test").

## 2. Scholarship sites (jeescholarship.com B.Tech, cuetscholarship.com UG)
Landing: hero with scholarship %, "Register Free" (OTP-style mobile field), steps strip, syllabus/pattern, FAQ, testimonials, countdown to test date.
Exam-portal pages (build UI now, wire later):
1. Registration (3 steps: details -> class/stream/target -> mode/slot) with confirmation + WhatsApp message.
2. Login by mobile + OTP (stub).
3. Admit card page (lookup by mobile/registration no.).
4. Free mock test (5-10 questions, timer, instant score) -> gate the detailed solutions behind lead form.
5. Syllabus, sample papers, previous papers download (lead-gated PDFs).
6. Scholarship slabs table (score band -> %), clearly with T&C and what the scholarship applies to.
7. Result page + scholarship certificate/score card; answer key page; rank predictor (marks -> rank band).
8. Counselling add-on: after result, "Book free counselling" and college predictor (JEE Main/CUET score -> colleges).
9. CUET site: subject/domain combo guide, college-by-score predictor (DU, IPU, etc.), CUET calendar.
10. JEE site: JEE Main percentile -> rank, JAC/IPU/NIT-IIIT predictors, branch guide.
11. Exam centre/mode info, helpline, refund/terms pages.
12. Refer-a-friend share link (WhatsApp prefilled).

## 3. Mobile lead-capture patterns that work
- Sticky bottom CTA + floating WhatsApp (prefilled text including page name/course).
- Quick forms: max 3 fields (name, mobile, course/class); numeric keypad for mobile; inline validation; WhatsApp consent checkbox.
- Progressive/multi-step form (one question per screen) for registration; first step captures mobile.
- Value-for-number gates: predictors, brochures, fee structures, cutoffs PDFs, solutions.
- Exit-intent popup (desktop) and timed/scroll bottom-sheet on mobile (once per session, easy to close; avoid blocking first screen).
- "Free counselling" slot booking; callback-in-30-min promise (only if true).
- Predictors/calculators as top-of-funnel tools; compare + shortlist drive return visits.
- Urgency that is real: actual test dates, registration deadline, counselling dates.
- Thank-you page with next step (join WhatsApp group, download syllabus) and conversion tracking events.

## 4. Quick wins - UI only, no backend
- Sticky CTA bar, WhatsApp float, click-to-call links.
- Forms posting to a placeholder/mailto/WhatsApp deep link (wa.me prefilled) or Formspree-type endpoint later.
- Predictor/fee calculator/mock test logic in client JS with static JSON data.
- Compare + shortlist via localStorage.
- Lead-gated downloads (form then reveal link) on client side for now.
- FAQ accordion, scholarship slab table, countdown timer, testimonials carousel (marked placeholder until real).
- Bottom-sheet popup with 7-10s delay/exit intent, frequency-capped.
- Static pages per college/course/exam for SEO; JSON-LD (FAQ, Organization, Course); fast images, lazy load.
- Analytics hooks (GA4/Meta pixel events) wired to every CTA.

## 5. Avoid
- Fake stats, invented "10,000+ students placed", made-up toppers/testimonials, stock photos presented as students, fake countdowns or "only 3 seats left".
- Claiming 100% placement, "guaranteed admission", or official affiliation with IPU/NTA/JAC if untrue; state clearly the sites are independent.
- Scholarship promises without published terms: show slabs, eligibility, validity, and what is waived.
- Predictors presented as final; always add disclaimer and data-year/source.
- Collecting data without privacy policy, consent and unsubscribe; no aggressive repeated popups; no full-screen interstitial on first load.
- Over-long forms, login walls before value, auto-play audio/video, cluttered ad-like banners.
- Copying content/logos/brand names from Allen, Aakash, PW, Shiksha, etc.
- Heavy JS or unoptimized images that slow 4G mobile loads.
