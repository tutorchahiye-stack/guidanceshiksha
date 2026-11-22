# Changes backlog (owner feedback, NOT applied yet)
Apply only after owner says "list complete". Applies to all 3 portals (Guidance, JEE, CUET) unless noted.

## A. Header / navigation (Guidance first)
- Header UI is breaking: debug and fix on all widths.
- Real logos coming from owner -> folder `public/brand/<site>_brand/<site>-logo.webp`, `-logo-white.webp`, `-icon.webp`, `-og.webp`; derive brand colour palette from logos.
- Nav text bigger. "Register Now" prominent.
- Colleges menu: rethink (SEO + ranking + leads); every college/category gets its own page.
- Courses menu: department-wise 3-column mega menu like Colleges; top courses outside, "All courses" inside.
- Admission menu in sequence: Registration, Admission Process, Fee Structure, Instructions & Documents, Scholarship, FAQ, Downloads (+ anything logical).
- Exams menu: 3-4 small columns, neat.
- Notices & News: separate IPU notices vs Guidance notices.

## B. Home page
- Countdown strip ("last date to register"): more attractive.
- Latest Updates: label whose notice it is (Guidance vs IPU) at top; clean source display; 2 columns.
- Enquiry form: consent checkbox UI broken (both places); phone default +91 shown; email handling; all fields equal height/width; course dropdown = ALL IPU courses, department-wise, searchable (type "BTech"); city dropdown = all Delhi/NCR cities, searchable.
- About section: better presentation; text contrast on background is poor; add a download button (brochure). 
- "61 colleges listed" line: replace with trust-building wording.
- IPU / NCR private / Deemed college sections: NO images; show as 3-column list/rows with View details + Enquire (lighter page, no image creation).
- Popular courses: move higher / better presentation; images only for top courses if they look good.
- Admission process: better presentation, animation, arrows between steps, concise text only.
- Scholarship strips: keep. Testimonials: keep but generic labels (no "parent/student" names).
- Participating institutes: auto-sliding marquee, 2 rows (one left, one right), logos + names.
- News/Blog, Social, FAQ: keep. Brochure/Downloads block: text left-aligned, both boxes same size.
- Get in touch: add Google Map (Guidance Shiksha, Dwarka Sector 11 - owner will share link), email, head office, timings.
- Footer: big "Guidance Shiksha"; only 2 phone numbers and 2 emails; less spacing; Explore programmes with all courses (slash-separated, department-wise, like BMGI) for SEO; top college names.

## C. Colleges listing page
- Advanced filters: search college/course/department/branch/exam/city/pincode/area (Delhi vs NCR), level, approx fee, ownership, affiliation; combos like exam + city -> colleges; exam eligibility check.
- Horizontal one-line rows (no images, no 2-card layout).
- Left filter + right sidebar widgets (enquiry, latest notices/news).

## D. College detail page
- Short bullet points, no paragraphs. Show: affiliation, established, category, location, exams accepted, eligibility, courses, approx fee, official-website source link (ONLY official site as source; no news/other sources) with redirect link.
- "Related colleges nearby" at bottom (e.g. MAIT -> MSIT, BPIT).
- Right sidebar (inquiry + notices). Mobile-first.

## E. Courses
- All courses department-wise (3 columns like colleges), searchable; course detail pages well presented.

## F. Lead capture (important)
- Capture PARTIAL forms: any field filled -> saved as incomplete/draft lead in admin even without submit. No lead should be lost.

## G. Registration flow
- Easier. Order: account -> instructions -> basic details (name, mobile, email) -> COURSE selection (clear presentation) -> rest. Mobile-first.

## H. Global
- Mobile responsiveness everywhere (most users on mobile). Banners responsive.
- Think as student, parent, consultant, teacher: no confusion, simple, show maximum useful data.
- SEO/ranking focus. Same improvements for JEE and CUET portals.

## I. JEE / CUET specifics (decided)
- JEE site: ENGINEERING only. Show only engineering colleges (not all IPU/NCR/deemed), only engineering courses, participating institutes = engineering colleges. Same presentation style as Guidance.
- CUET site: only UG courses relevant to CUET (BBA, BCA, B.Com, BA, B.Sc, etc.) and their colleges. No full course list.
- Contact, map, phones, head office = Guidance Shiksha's (single head office, all control from there).
- Add YouTube playlist section (auto-updating from a playlist ID, no manual work).
- Popups must auto-close after some time (not stay forever).
- Header UI is broken on all 3 sites.

## J. Features to build later (after UI)
- Auto email + WhatsApp on registration (correct data only), fee receipt PDF auto, payment due reminders, event triggers.
- Support ticket system. WhatsApp bulk broadcast + email marketing (approach/follow-up for enquiries).
- CRM: lead source (UTM), pipeline stages, calling/follow-up tasks, who handles which lead, consultant/referral leads, dues, reports A-Z, tabs for ease.
- Admin: easy for anyone, central control of 3 sites, import/export, team access, site settings, advanced SEO, analytics, Search Console.
- Social media content + posting, ads follow-up from the same system. Automation over manual work.
- Security hardening, performance optimisation (site, admin, DB). Budget/vendor summary (see docs/PLAN.md).

## K. Data layer (no hardcoding, everything in DB)
- Pull ALL IPU-affiliated colleges and ALL programmes from the official IPU website (ipu.ac.in: affiliated institutions, programme codes, schools) into the DB; keep source URL + fetched date per record; re-sync job.
- Normalised master tables: states, districts/cities, areas, pincodes (official India Post / data.gov.in dataset), colleges, programmes (with IPU programme codes), departments, exams, eligibility, fees (approx + source). All dropdowns/filters/menus/footer course lists/SEO pages read from DB, not code constants.
- Admin can add/edit/import/export all of the above. Seed/import scripts idempotent; migrations only.
- Expert-level, future-proof: unique keys, indexes, soft delete, audit, versioned imports.

## L. Round 2 feedback after live review (NOTED ONLY, NOT applied; owner will say "start"; applies to all 3 sites)
### Home
- Latest Updates & Enquiry: enquiry form FIRST, notices after (also on mobile); keep notices card at its earlier size/weight; show only 3-4 notices (4 on mobile) with SHORT titles (about half), 'View all'; no blank space under the form; equal heights.
- Cities: ALL Delhi cities/areas (+ NCR) in every city dropdown, searchable.
- About: redesign with icons visible, better presentation, download button.
- Official icons everywhere (social etc.): official brand colours always, no hover colour change (no yellow hover); fix icon vertical misalignment; fix any too-dark/low-contrast spots.
- Explore Colleges: remove 'Enquire' buttons (View details only; enquiry popup/sidebar inside the college page); make column titles (IPU Colleges / Delhi-NCR Private / Deemed) look different from college names; 'View all' as equal-size CTA buttons with consistent spacing.
- Admission process: steps clickable (Register -> registration etc.) + a 'Start Registration' button below.
- Testimonials: horizontal carousel (one row, also mobile). Participating institutes marquee: slower; logos uploadable from Admin (yes, already built: Admin > Participating institutes).
- Google rating (4.9) badge at top, clickable to the Google profile.
- FAQ + Downloads: equal boxes and equal content, no blank space, smaller FAQ text, more downloads or fewer FAQs.
- Get in touch: no big blank under the form; two small QR codes (WhatsApp join, Save contact vCard); real Google Map embed; remove timings (footer has them); equal content.
- Footer: 'Guidance Shiksha' text less bold; social icons official colours, no hover colour; add a blank-line gap + divider between department groups in the course list (Medical & Allied, Management, Law) to avoid confusion.
- Floating buttons: text-only vertical strip, moved up/centred; WhatsApp, Enquiry, Register in one horizontal line; remove the mobile bottom Call/WhatsApp/Register bar (use the small horizontal floating one, smaller).
- All 'Register Now' buttons more highlighted/clearly clickable; clicking should load fast.
- Countdown: improve contrast (disappears into the blue), white box or different background; add a strip (programmes offered / latest notifications marquee) after countdown; improve banners.
- Add tools (calculators/predictors) on site later.
### Mobile (main audience; UI too big in many places, reduce sizes)
- Popular courses: filter button instead of tabs; show only 4 first then View all; smaller course buttons/text. About and Explore Courses sections: improve (tabs not liked). Testimonials single-row carousel. FAQ smaller. CTA buttons smaller everywhere. Registration: 'Important instructions' must appear BEFORE 'Register candidates'; OTP/security buttons too big.
### Colleges list page
- Default: IPU colleges first (all IPU top to bottom), not NCR first. Pagination (10 per page; option 10/20/50). More sort options. Dropdown icons too close to the right edge (fix everywhere). Short course names in list (BTech CSE, AI DS, ME...), full names only on detail. Real IPU count from ipu.ac.in (>22; fetch or owner gives PDF). Exam list shorter. Exams page: CUET UG page UI breaks after 'Jamia Hamdard' (investigate/fix).
### College detail
- Remove 'Latest notices' widget; sidebar sticky/fixed (no long scroll); City MANDATORY in every enquiry form, message optional; more attractive sidebar content; enquiry popup on click.
### Notices & Updates page
- Month-wise (latest month first), pagination 1 2 3..., search, left sidebar (month filter, course-type filter like BTech), right sidebar enquiry form; notice DETAIL page on our own site (no images, main content only) instead of redirecting to IPU.
### Other pages
- Contact page UI is broken: fix + add map. About page: presentable, leadership/founder section (dummy for now). 
- Deep re-check of ALL pages (colleges list/detail, courses, exams, contact, about) for broken UI and oversized elements.
