# Competitor teardown: college list and detail pages

Evidence note: direct fetches of shiksha, collegedunia, careers360 returned 403. Findings
marked [V] come from search snippets and listing titles; [K] are general known patterns of
these sites and need a manual browser check before we copy anything. Nothing here is invented
data; no competitor content should be reused.

## 1. URL patterns, titles, schema, internal links
- [V] collegedekho: /colleges-in-delhi_city, /colleges-in-delhi-city-listing-509/?page=N,
  /btech-colleges-in-delhi-city-listing-1665-509/ (course x city, id-suffixed, deep pagination to p25).
- [V] collegedekho: /engineering/colleges-in-delhi/ ; /colleges/ip-university-admission (exam/university hub).
- [V] careers360: engineering.careers360.com/colleges/list-of-be-btech-colleges-in-delhi-ncr (stream subdomain);
  /university/<slug>-delhi/ with sub-pages /courses, /all-questions?page=N (Q&A pages indexed in bulk).
- [V] collegedunia: /delhi-colleges, /delhi-ncr-colleges, /delhi-ncr/cuet-score-accepting-colleges (exam x city),
  /university/<id>-<slug>/ .
- [V] getmyuni: /all-colleges/delhi, /all-colleges/delhi-ncr (listing says 410 colleges).
- [V] shiksha: /university/<slug>-<id>, /university/<slug>-<id>/admission (one URL per tab: admission, courses, fees...).
- Title formula [V]: "Top <Course> Colleges in <City> <YEAR>" ; detail: "<College>: Admission 2026, Fees, Courses,
  Cutoff, Ranking, Placement" (collegedunia); shiksha "Cutoff 2026, Fees, Courses, Placement, Admission and Ranking".
  H1 mirrors title; the year is bumped every cycle. Getmyuni adds "Eligibility" and "ROI".
- Schema [K]: ItemList/BreadcrumbList on lists; CollegeOrUniversity/EducationalOrganization + AggregateRating,
  FAQPage, Article on detail. Verify with view-source.
- Internal links [K]: breadcrumbs, "popular cities/courses/exams" footers, "similar/nearby colleges", exam pages
  (cutoff, counselling dates), news feed, Q&A threads, "colleges accepting <exam>" hubs.

## 2. College detail page
- Section order [K, consistent with titles]: hero (name, city, ownership, established, rating, CTAs) ->
  sticky tab bar (Overview, Courses and Fees, Admission, Cutoff, Placements, Reviews, Facilities, Gallery, News, Q&A)
  -> highlights table -> courses and fees -> eligibility and admission process -> cutoff tables -> placement
  stats -> reviews -> FAQs -> similar colleges.
- Fields [V/K]: affiliation (e.g. GGSIPU), approvals (AICTE/UGC/NAAC/NBA), established, ownership, address,
  courses with total fee, exams accepted (IPU CET, CUET, JEE Main), average/highest package, round-wise rank cutoffs
  (collegedunia shows IPU CET round 3 ranks), 120+ affiliated colleges in IPU hub pages.
- Gated behind lead forms [K]: brochure PDF, full fee structure, detailed cutoff PDF, "check eligibility",
  read-all-reviews, counselling slots, scholarship info.
- Weakness seen [V]: many numbers are approximate/old (cutoffs 2019-2024 mixed with 2026); fees vague ranges.

## 3. List page filters and sort
- Careers360 [V]: Sort by Careers360 Ranking; filters Ownership, Fee, Top Institutions, Study Mode, Gender Diversity.
- Collegedekho [V]: city + course + level in URL; cards show fee range, exams accepted, rating, 260-269 results.
- Shiksha/collegedunia [K]: stream, degree, exam accepted, fee slider, ownership, rating, approvals, NIRF, state/city/area,
  sort by popularity, fees, rating, ranking.
- Cards [K]: logo, rating, ranking badge, fee, avg package, exams, buttons "Apply Now", "Download Brochure", "Compare".

## 4. Lead capture and trust
- [K] Per-card "Apply Now / Download Brochure / Get Fees"; sticky bottom bar on mobile; exit and timed popups;
  OTP-verified phone form; "Talk to expert"; compare tray; save/shortlist requiring login.
- Tools [K]: rank/college predictors, exam alerts (WhatsApp/email), counselling-date reminders, free e-books/PDFs.
- Trust [K]: "x lakh students helped", rating counts, verified-review badges, expert/author bylines and "updated on" dates,
  "official source" links, NIRF/NAAC badges, media logos.
- IPU consultancies [V]: careerplanb.co (IPU management-quota explainer, advises written fee breakdown),
  directadmissioninfo, mbaquota.com. Mostly phone-number-led, thin pages, "direct admission" claims. Note IPU
  states affiliated colleges may not give direct admission (per Collegedunia snippet), so this is a legal/trust risk.

## 5. TOP 15 to add or copy in spirit (ranked)
1. Course x city and exam x city landing pages (/b-tech-colleges-in-delhi-ncr, /ipu-cet-accepting-colleges) with unique intro.
2. Per-college detail with a stable URL and tabbed anchors (fees, cutoff, admission, placements) on one indexable page.
3. Verified, dated data: "Fees for 2026-27, source: college notice, updated <date>" beats approximate competitor ranges.
4. IPU CET round-wise cutoff tables by branch/category as HTML (not PDF); the biggest high-intent query set.
5. Sticky mobile CTA: "Get fee + cutoff on WhatsApp" with 2 fields (name, phone) and OTP only at the end.
6. IPU rank/percentile -> college predictor (free result first, lead capture for the saved shortlist).
7. Dedicated IPU counselling guide with live dates, choice-filling help, and a "book free counselling" CTA.
8. List filters: course, fee slider, exam accepted, area (Dwarka/Rohini/Noida...), ownership, NAAC/NBA; sort by fee, cutoff, rating.
9. Compare (2-3 colleges) page with shareable URL; each compare combo is a long-tail page.
10. FAQPage + BreadcrumbList + ItemList + CollegeOrUniversity JSON-LD on all templates.
11. "Similar colleges", "same course nearby", "accepts the same exam" blocks to build internal link graph.
12. Counsellor profile and byline with real photo, qualification, "updated on" date on every page (E-E-A-T).
13. Honest "management quota vs counselling" explainer; trust moat against dubious direct-admission sellers.
14. Scholarship test site cross-links: "win up to x% fee waiver" banner on college pages (our unique offer).
15. WhatsApp/email alerts for counselling rounds and cutoff releases; drives repeat visits and leads.

## 6. Avoid
- Popups on first paint, forced login to see fees, and fake "limited seats" counters.
- Thin duplicate city/course pages with only the name swapped; index only pages with real data (noindex rest).
- Mixing old and new cutoffs without years; unverifiable placement claims and "100% placement".
- "Guaranteed direct admission" language; keep claims aligned with IPU rules.
- Deep pagination as primary crawl path (collegedekho reaches page 25); use filters plus curated hubs instead.
- Scraping or paraphrasing competitor text; write original data-led content.
