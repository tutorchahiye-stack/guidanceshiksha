# ChatGPT image prompts: sab ek jagah

Kaise use karein: har prompt ko ChatGPT (image generation) mein paste karein. Ek baar mein ek image banwayein. Image aane par https://squoosh.app par webp mein convert karein (quality 80) aur neeche diye naam se save karke `public/banners/` ya `public/brand/` mein daal dein.
Agar ChatGPT size sahi na de, to bolein: "Same image, exact size WIDTHxHEIGHT px, crop don't stretch."

## Sabhi prompts ke liye common rules (har prompt ke saath ye bhi paste karein)
> Flat modern vector illustration style, clean and professional, Indian students (diverse, realistic skin tones, casual smart clothing), bright but not cluttered. Text must be large, sharp and spelled exactly as given. Leave a calm empty area at the LOWER-LEFT for a button (do not draw any button). Do NOT include: phone numbers, email, website address, logos of real colleges or universities, rankings, percentages, "100% placement", fake awards, tiny text, watermarks.

Brand colours (hex):
- Guidance Shiksha: navy #0F2A5C, orange #D9480F, yellow #FFB703
- JEE Scholarship: navy #10284A, green #0B7A5B, yellow #FFC83D
- CUET Scholarship: purple #2E1257, magenta #B5174F, amber #FFB300

## Kul images: 26
- Hero banners: 10 banners x 2 sizes = 20 images (zaroori)
- Brand: 3 logo + 3 icon + 3 OG = 9 (zaroori; ye site mein turant lagenge)
- Optional strips aur cards: neeche alag diye hain (abhi site mein wired nahi, baad mein jodunga)

---

# A. HERO BANNERS (zaroori, site mein wired hain)
Har banner ke 2 versions: Desktop 1920x600 (text beech ke 1200px mein) aur Mobile 800x1000 (portrait, text upar ke 60% mein). Mobile pehle banwayein.
File names: `public/banners/<site>-banner-<n>-desktop.webp` aur `<site>-banner-<n>-mobile.webp`

## A1. GUIDANCE SHIKSHA (4 banners). Colours: navy, orange, yellow

### guidance-banner-1 (Admissions open)
Headline: "Admissions 2027 Are Open"
Sub-line: "Free counselling for IPU & Delhi-NCR colleges"
Prompt:
> Create a web banner, size {1920x600 px landscape | 800x1000 px portrait}. Background: deep navy #0F2A5C gradient with subtle orange #D9480F accents. Left/top: large white headline "Admissions 2027 Are Open" and smaller yellow #FFB703 sub-line "Free counselling for IPU & Delhi-NCR colleges". Right/bottom: three happy Indian college students with books and a laptop in front of a simple campus building silhouette. Keep the lower-left empty for a button.

### guidance-banner-2 (IPU colleges)
Headline: "IPU Affiliated Colleges"
Sub-line: "Compare courses, locations & eligibility"
> Create a web banner, size {1920x600 px | 800x1000 px}. Orange #D9480F to deep navy #0F2A5C gradient. Large white headline "IPU Affiliated Colleges", sub-line "Compare courses, locations & eligibility" in light yellow. Illustration: a modern engineering college building with a few students walking, small icons of gears, code brackets and a graduation cap floating around. Lower-left empty.

### guidance-banner-3 (Courses)
Headline: "B.Tech • BBA • BCA • MBA • Law"
Sub-line: "Find the right course after 12th"
> Create a web banner, size {1920x600 px | 800x1000 px}. Navy #0F2A5C background with a bright yellow #FFB703 shape. Headline in white "B.Tech • BBA • BCA • MBA • Law", sub-line "Find the right course after 12th". Illustration: five small round icons (circuit chip, briefcase, laptop, scales of justice, books) arranged around one smiling student holding a notebook. Lower-left empty.

### guidance-banner-4 (Scholarship tests)
Headline: "CUET & JEE Scholarship Tests"
Sub-line: "Merit-based scholarship opportunities"
> Create a web banner, size {1920x600 px | 800x1000 px}. Navy #0F2A5C background blending into a purple-green gradient on the right. White headline "CUET & JEE Scholarship Tests", yellow sub-line "Merit-based scholarship opportunities". Illustration: a student at a desk with a laptop taking an online test, a certificate and a trophy icon beside, a calendar icon. No percentages, no amounts. Lower-left empty.

## A2. JEE SCHOLARSHIP (3 banners). Colours: navy, green, yellow

### jee-banner-1
Headline: "JEE Scholarship Test 2026"
Sub-line: "Register now for B.Tech admission & scholarship"
> Create a web banner, size {1920x600 px | 800x1000 px}. Deep navy #10284A with green #0B7A5B shapes and yellow #FFC83D highlights. White headline "JEE Scholarship Test 2026", sub-line "Register now for B.Tech admission & scholarship". Illustration: engineering student with laptop, circuit and atom icons, formula symbols (sin, integral) floating softly. Lower-left empty.

### jee-banner-2
Headline: "B.Tech Admission + Scholarship"
Sub-line: "3-hour online test based on the JEE Main syllabus"
> Create a web banner, size {1920x600 px | 800x1000 px}. Navy #10284A background with a green #0B7A5B diagonal band. White headline "B.Tech Admission + Scholarship", sub-line "3-hour online test based on the JEE Main syllabus". Illustration: two students solving problems on a laptop, a stopwatch icon and a checklist. Lower-left empty.

### jee-banner-3 (consultancy)
Headline: "Free Admission Counselling"
Sub-line: "By Guidance Shiksha experts"
> Create a web banner, size {1920x600 px | 800x1000 px}. Navy #10284A with warm yellow #FFC83D accent. White headline "Free Admission Counselling", sub-line "By Guidance Shiksha experts". Illustration: a friendly counsellor talking to a student and parent at a desk, speech-bubble icons. Lower-left empty.

## A3. CUET SCHOLARSHIP (3 banners). Colours: purple, magenta, amber

### cuet-banner-1
Headline: "CUET Scholarship Test 2026"
Sub-line: "Register now for UG admission & scholarship"
> Create a web banner, size {1920x600 px | 800x1000 px}. Deep purple #2E1257 with magenta #B5174F shapes and amber #FFB300 highlights. White headline "CUET Scholarship Test 2026", sub-line "Register now for UG admission & scholarship". Illustration: undergraduate student with books and laptop, small icons of a graduation cap, a book and a globe. Lower-left empty.

### cuet-banner-2
Headline: "BBA • BCA • B.Com • BA • B.Sc"
Sub-line: "Admission + scholarship through one test"
> Create a web banner, size {1920x600 px | 800x1000 px}. Purple #2E1257 background with magenta #B5174F curved band. White headline "BBA • BCA • B.Com • BA • B.Sc", sub-line "Admission + scholarship through one test". Illustration: a group of three students of different streams with symbols (laptop, calculator, books). Lower-left empty.

### cuet-banner-3 (consultancy)
Headline: "Free Admission Counselling"
Sub-line: "By Guidance Shiksha experts"
> Create a web banner, size {1920x600 px | 800x1000 px}. Purple #2E1257 with amber #FFB300 accent. White headline "Free Admission Counselling", sub-line "By Guidance Shiksha experts". Illustration: counsellor and student at a desk with a laptop, speech bubbles. Lower-left empty.

---

# B. BRAND FILES (zaroori; `public/brand/`)
Logo ChatGPT se bilkul final nahi aata. Agar aap ke paas apna logo hai, wo use karein. Nahi to ye prompts concept ke liye hain.

## B1. Logo (per site): `<site>-logo.png`, 1200x400, transparent background
> Create a simple modern wordmark logo, 1200x400 px, transparent background. Text "Guidance Shiksha" (or "JEE Scholarship" / "CUET Scholarship") in bold rounded sans-serif, with a small graduation-cap-and-book icon on the left. Colours: {navy #0F2A5C with orange #D9480F accent | navy #10284A with green #0B7A5B | purple #2E1257 with magenta #B5174F}. Flat, no gradients, no shadows, crisp edges.
Aur ek white version: `<site>-logo-white.png` (same logo, all white, transparent bg) ke liye: "Same logo in pure white for dark backgrounds."

## B2. App icon / favicon: `<site>-icon.png`, 512x512, solid background
> Create a square app icon, 512x512 px. Solid {navy #0F2A5C | navy #10284A | purple #2E1257} rounded-square background, centred bold white letters "GS" ("JEE" / "CUET") with a small {orange | green | magenta} underline accent. Simple, readable at 32px, no gradients.

## B3. Social share (OG) image: `<site>-og.png`, 1200x630
> Create a social share image, 1200x630 px. {Navy #0F2A5C with orange accent | navy #10284A with green accent | purple #2E1257 with magenta accent} background. Large white text "Guidance Shiksha" (or "JEE Scholarship Test 2026" / "CUET Scholarship Test 2026"). Sub-line "Admission guidance for IPU & Delhi-NCR colleges" (JEE: "B.Tech admission + scholarship test" / CUET: "UG admission + scholarship test"). Student illustration on the right. Keep all text inside the central 1000x500 area.

---

# C. OPTIONAL (abhi site mein wired nahi, banwa lein to main baad mein laga dunga)

## C1. Scholarship strips (Guidance home par 2): 1200x240 desktop, 800x300 mobile
> Wide strip banner, {1200x240 | 800x300} px. Purple-magenta gradient. Text "CUET Scholarship Test" with small line "Admission + scholarship for UG courses". Small illustration of a student with a certificate on the right. Empty space on the left for a button.
(Dusra strip: green-navy gradient, "JEE Scholarship Test", "Admission + scholarship for B.Tech".)

## C2. Guidance consultancy strips (JEE/CUET par): 1200x240 desktop, 800x300 mobile
> Wide strip banner, {1200x240 | 800x300} px. Navy #0F2A5C with orange #D9480F accent. Text "Need help choosing a college?" with line "Get free admission counselling from Guidance Shiksha". Small counsellor illustration on the right. Empty space on the left for a button.

## C3. Department cards (8 images, 600x400 each): engineering, medical-allied, management, law, computer-applications, education, journalism-media, design-architecture
> Flat vector illustration card image, 600x400 px, soft pastel background, one centred scene for the subject {Engineering: gears, circuit board and a student with a laptop | Medical & Allied: stethoscope, pill, nursing cap | Management: briefcase, bar chart, handshake | Law: scales of justice, gavel, book | Computer Applications: laptop with code, cloud, mouse | Education: blackboard, teacher, books | Journalism & Media: microphone, camera, newspaper | Design & Architecture: pencil, ruler, building blueprint}. No text, no logos.

## C4. About us image: 800x600
> Flat vector illustration, 800x600 px: a friendly counsellor and two students discussing admission options at a desk with a laptop, a map of Delhi-NCR on the wall, warm professional colours (navy, orange, yellow). No text.

---

# D. Jo ChatGPT se NAHI banega (aap ko dena hai)
- Partner institutes ke asli logos (400x200, transparent): `public/institutes/<slug>.webp`. Inhe sirf college se ya unki website se lein, ChatGPT se mat banwayein.
- Asli student/counsellor photos, Google reviews.
- PDFs (brochure, fee sheet, syllabus).
