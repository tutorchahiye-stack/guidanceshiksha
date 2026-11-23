import type { SiteConfig } from "./types";
import { PARTICIPATING_INSTITUTES, COURSE_DEPTS, CUET_STRIP, DOWNLOADS, FOOTER_CATEGORIES, FOOTER_LINKS, JEE_STRIP, PLACEHOLDER_TESTIMONIALS, buildNav, HEAD_OFFICE_CONTACT } from "./shared";

const TBA = "To be announced";

const CUET_STRIP_OWN = { ...CUET_STRIP, href: "/registration", cta: "Register for the test", text: "Common University Admission cum Scholarship Test 2026. Register online in minutes." };

export const cuet: SiteConfig = {
  key: "cuet",
  domain: "cuetscholarship.com",
  name: "CUET Scholarship",
  shortName: "CUET",
  tagline: "Common University Admission cum Scholarship Test 2026",
  theme: { navy: "#0B3469", navyDark: "#06234A", accent: "#C97F0A", accent2: "#F2B544", bg: "#F5F8FF", blue: "#1F5FB0" },
  seo: {
    title: "CUET Scholarship | Common University Admission cum Scholarship Test 2026",
    description:
      "Register for the Common University Admission cum Scholarship Test 2026 for undergraduate programmes: BBA, BA, B.Com, BCA, B.Sc and more. 3-hour, 90-question online aptitude test with a merit-based scholarship opportunity.",
    keywords: ["CUET scholarship", "undergraduate scholarship test 2026", "BBA BA B.Com BCA B.Sc admission", "university admission scholarship test", "Common University Admission cum Scholarship Test"],
  },
  contact: HEAD_OFFICE_CONTACT,
  legalEntity: "GIPSM Technology India Pvt Ltd",
  disclaimer:
    "The Common University Admission cum Scholarship Test is a private scholarship test. It is not the CUET (UG) conducted by the National Testing Agency and is not run by the Government of India or any university. Scholarship availability, amounts and dates are decided by the participating institutions and will be announced on this website. Participation does not guarantee admission or a scholarship.",
  cta: { label: "Register Now", sub: "Test 2026", href: "/registration" },
  about:
    "The Common University Admission cum Scholarship Test helps Class 12 students earn a merit-based scholarship while seeking admission to undergraduate programmes such as BBA, BA, B.Com, BCA and B.Sc. The test is held online.",
  /** CUET portal shows undergraduate programmes relevant to CUET (BBA, BCA, B.Com, BA, B.Sc ...) only. */
  catalogScope: { levels: ["UG"], departments: ["Management", "Computer Applications & IT", "Commerce & Arts", "Journalism & Media"] },
  nav: buildNav(true, { levels: ["UG"], departments: ["Management", "Computer Applications & IT", "Commerce & Arts", "Journalism & Media"] }),
  categories: FOOTER_CATEGORIES,
  programmes: [
    { title: "BBA", icon: "brief", href: "/registration", desc: "Bachelor of Business Administration for management and leadership careers." },
    { title: "BA", icon: "book", href: "/registration", desc: "Bachelor of Arts programmes across humanities and social sciences." },
    { title: "B.Com", icon: "wallet", href: "/registration", desc: "Commerce degree for accounting, finance and business careers." },
    { title: "BCA", icon: "cog", href: "/registration", desc: "Bachelor of Computer Applications for software and IT careers." },
    { title: "B.Sc", icon: "spark", href: "/registration", desc: "Science programmes for research and technology-focused careers." },
    { title: "Other UG programmes", icon: "cap", href: "/registration", desc: "More undergraduate programmes at participating institutes." },
  ],
  enquiryCourses: ["BBA", "BA", "B.Com", "BCA", "B.Sc", "Other UG programme", "Not sure yet"],
  home: {
    banners: [
      { image: "/banners/cuet_banners/CUET_Scholarship_1_desktop_1920x480.webp", mobileImage: "/banners/cuet_banners/CUET_Scholarship_1_mobile_800x800.webp", alt: "CUET Admission cum Scholarship Test for undergraduate (UG) courses", href: "/registration", cta: "Register Now" },
      { image: "/banners/cuet_banners/CUET_Scholarship_2_desktop_1920x480.webp", mobileImage: "/banners/cuet_banners/CUET_Scholarship_2_mobile_800x800.webp", alt: "BBA, BCA, B.Com, BA, B.Sc. Courses you can reach through CUET", href: "/eligibility", cta: "View Details" },
      { image: "/banners/cuet_banners/CUET_Scholarship_3_desktop_1920x480.webp", mobileImage: "/banners/cuet_banners/CUET_Scholarship_3_mobile_800x800.webp", alt: "Score well, save more. Merit-based scholarship at partner institutes", href: "/registration", cta: "Register Now" },
      { image: "/banners/cuet_banners/CUET_Scholarship_4_desktop_1920x480.webp", mobileImage: "/banners/cuet_banners/CUET_Scholarship_4_mobile_800x800.webp", alt: "Free counselling by experts. Choose the right college with confidence", href: "https://guidanceshiksha.in", cta: "Get Free Counselling" },
    ],
    promo: { name: "Guidance Shiksha - Admission Consultancy", text: "Not sure which college or course to choose? Talk to our admission counsellors.", cta: { label: "Get free admission counselling", href: "https://guidanceshiksha.in" }, external: true, image: "/promo/cuet-guidance-counselling-strip-desktop.webp", mobileImage: "/promo/cuet-guidance-counselling-strip-mobile.webp", alt: "Need help choosing a college? Get free admission counselling from Guidance Shiksha" },
    countdown: {
      label: "CUET Scholarship Test: registration closes in",
      // TODO: placeholder date. Replace once the organisers announce the registration deadline.
      date: "2027-06-30T23:59:59",
      text: "Exam and scholarship dates: To be announced. Register now to be notified.",
      cta: { label: "Register for the test", href: "/registration" },
    },
    updates: {
      heading: { title: "Latest Updates & Enquiry", subtitle: "Scholarship updates, official notices and a quick way to reach us" },
      enquiryTitle: "Enquire Now",
      enquirySubtitle: "Share your details and we will call you back.",
      tabs: [
        {
          label: "Scholarship Updates", sources: ["CUET Scholarship"], viewAll: { label: "View all notices", href: "/notices" },
          fallback: [
            { title: "Exam date: To be announced", href: "/registration", source: "CUET Scholarship" },
            { title: "Scholarship slabs: To be announced", href: "/registration", source: "CUET Scholarship" },
          ],
        },
        { label: "NTA / CUET Notices", sources: ["NTA"], viewAll: { label: "View all notices", href: "/notices" }, fallback: [{"title":"NTA: CUET (UG) official notices and information bulletin","href":"https://cuet.nta.nic.in","source":"NTA"}] },
      ],
    },
    about: {
      heading: { title: "About the CUET Scholarship Test", subtitle: "Common University Admission cum Scholarship Test 2026" },
      paragraphs: [
        "The Common University Admission cum Scholarship Test helps Class 12 students earn a merit-based scholarship while seeking admission to undergraduate programmes such as BBA, BA, B.Com, BCA and B.Sc. The test is held online.",
        "It is a private admission cum scholarship test and is not conducted by the NTA or any university. Scholarship slabs and dates will be announced on this website.",
      ],
      highlights: ["3 hours, 90 MCQs", "Merit-based, no category reservation", "Simple online registration", "Open to Class 12 passed or appearing in 2026"],
      cta: { label: "Register for the test", href: "/registration" },
      imageLabel: "CUET Scholarship | Test 2026",
    },
    stats: [
      { icon: "award", value: "Merit", label: "Scholarship based" },
      { icon: "bank", value: "", label: "Institutes listed", auto: "colleges" },
      { icon: "users", value: "Free", label: "Guidance and counselling" },
      { icon: "check", value: "Online", label: "Simple registration" },
    ],
    ipuHeading: { title: "IPU Affiliated Colleges" },
    ncrHeading: { title: "Delhi-NCR Private Colleges" },
    deemedHeading: { title: "Deemed Universities" },
    coursesHeading: { title: "Courses", subtitle: "Programmes offered by institutes in Delhi and Delhi-NCR" },
    courseDepts: COURSE_DEPTS,
    stepsHeading: { title: "Admission & Scholarship Process", subtitle: "Seven simple steps to register for the test" },
    steps: [
      { icon: "userplus", title: "Registration", text: "Create your candidate account with a unique email and mobile number." },
      { icon: "user", title: "Personal details", text: "Enter your personal information." },
      { icon: "book", title: "Examination details", text: "Add your 10th and 12th examination details." },
      { icon: "pin", title: "Address", text: "Provide your correspondence address." },
      { icon: "cap", title: "Apply course", text: "Select the programme you want to apply for." },
      { icon: "upload", title: "Photo & signature", text: "Upload your passport photograph and signature." },
      { icon: "wallet", title: "Pay fee online", text: "Pay the fee online and submit. Save your application number, print the form and receipt." },
    ],
    scholarshipHeading: { title: "Scholarship Tests", subtitle: "Admission cum scholarship tests by the same organisers" },
    scholarships: [CUET_STRIP_OWN, JEE_STRIP],
    testimonialsHeading: { title: "What Students & Parents Say", subtitle: "Reviews from our community" },
    testimonials: PLACEHOLDER_TESTIMONIALS,
    participatingInstitutes: PARTICIPATING_INSTITUTES,
    institutesHeading: { title: "Participating Institutes", subtitle: "Institutes in Delhi and Delhi-NCR (IPU, private and deemed)" },
    newsHeading: { title: "Latest News & Blog", subtitle: "Guides and updates" },
    socialHeading: { title: "Follow Us", subtitle: "Stay connected for updates" },
    faqHeading: { title: "FAQs & Downloads" },
    faqs: [
      { q: "Who can apply?", a: "Indian citizens who have passed Class 12 or are appearing in 2026, for undergraduate programmes." },
      { q: "Is there an age limit?", a: "There is no strict upper age limit." },
      { q: "What is the test pattern?", a: "A 3-hour online test with 90 multiple-choice questions in three sections: Verbal Ability & Reading Comprehension; Quantitative Aptitude & Logical Reasoning; Data Interpretation & Logical Reasoning." },
      { q: "What is the fee?", a: `${TBA}. It will be published on this website.` },
      { q: "Which documents do I need?", a: "Aadhaar or school ID, latest marksheet, passport-size photograph and signature. Enrolled students also need admission proof; EWS candidates need an income certificate." },
      { q: "Can one email or mobile number be used for several candidates?", a: "No. Each candidate must use a unique email address and mobile number." },
      { q: "Money was debited but I got no confirmation. What now?", a: "Contact us with your transaction details. Do not pay again until we confirm the status." },
      { q: "Is this the NTA CUET (UG)?", a: "No. This is a separate private admission cum scholarship test. See the Disclaimer for details." },
    ],
    downloads: DOWNLOADS,
    contactHeading: { title: "Get in Touch", subtitle: "Call us, visit us or send a quick message" },
    finalCta: {
      title: "Ready to take the test?",
      text: "Register online in a few minutes. Scholarship slabs and exam dates will be announced here.",
      primary: { label: "Register Now", href: "/registration" },
      secondary: { label: "Contact Us", href: "/contact" },
    },
  },
  footer: {
    usefulLinks: [...FOOTER_LINKS.slice(0, 5), { label: "Eligibility", href: "/eligibility" }, { label: "How to Apply", href: "/application-procedure" }, FOOTER_LINKS[7]],
    policies: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms & Conditions", href: "/terms-and-conditions" },
      { label: "Refund Policy", href: "/refund-policy" },
      { label: "Disclaimer", href: "/disclaimer" },
    ],
    sisterSites: [{ label: "JEE Scholarship", url: "https://jeescholarship.com" }],
  },
  lang: "en-IN",
};
