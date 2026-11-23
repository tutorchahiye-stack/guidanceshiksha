import type { SiteConfig } from "./types";
import { PARTICIPATING_INSTITUTES, COURSE_DEPTS, CUET_STRIP, DOWNLOADS, FOOTER_CATEGORIES, FOOTER_LINKS, JEE_STRIP, PLACEHOLDER_TESTIMONIALS, buildNav, HEAD_OFFICE_CONTACT } from "./shared";

const TBA = "To be announced";

const JEE_STRIP_OWN = { ...JEE_STRIP, href: "/registration", cta: "Register for the test", text: "Joint Entrance Exam Admission cum Scholarship Test 2026. Register online in minutes." };

export const jee: SiteConfig = {
  key: "jee",
  domain: "jeescholarship.com",
  name: "JEE Scholarship",
  shortName: "JEE",
  tagline: "Joint Entrance Exam Admission cum Scholarship Test 2026",
  theme: { navy: "#143457", navyDark: "#0B2037", accent: "#B07F12", accent2: "#E3B24A", bg: "#F6F8FB", blue: "#1F5A8A" },
  seo: {
    title: "JEE Scholarship | Joint Entrance Exam Admission cum Scholarship Test 2026",
    description:
      "Register for the Joint Entrance Exam Admission cum Scholarship Test 2026 for B.Tech / B.E. admission. 3-hour, 90-question online test based on the JEE Main syllabus. Merit-based scholarship opportunity.",
    keywords: ["JEE scholarship", "B.Tech scholarship test 2026", "engineering admission scholarship", "JEE Main syllabus test", "Joint Entrance Exam Admission cum Scholarship Test"],
  },
  contact: HEAD_OFFICE_CONTACT,
  legalEntity: "GIPSM Technology India Pvt Ltd",
  disclaimer:
    "The Joint Entrance Exam Admission cum Scholarship Test is a private scholarship test and is not conducted by the NTA, the Government of India or any university. It is not the JEE Main or JEE Advanced examination. Scholarship availability, amounts and dates are decided by the participating institutions and will be announced on this website. Participation does not guarantee admission or a scholarship.",
  cta: { label: "Register Now", sub: "Test 2026", href: "/registration" },
  about:
    "The Joint Entrance Exam Admission cum Scholarship Test gives Class 12 students an opportunity to earn a merit-based scholarship while seeking admission to B.Tech / B.E. programmes. The test follows the JEE Main syllabus and is held online.",
  /** JEE portal shows engineering only (menus, footer programme links, college lists). */
  catalogScope: { departments: ["Engineering & Technology"] },
  nav: buildNav(true, { departments: ["Engineering & Technology"] }),
  categories: FOOTER_CATEGORIES,
  programmes: [
    { title: "B.Tech / B.E.", icon: "tool", href: "/registration", desc: "Engineering programmes across computer science, electronics, mechanical, civil and allied branches." },
    { title: "Scholarship-Only Option", icon: "award", href: "/registration", desc: "Already enrolled in a B.Tech programme? You can still apply for the scholarship through this option." },
  ],
  enquiryCourses: ["B.Tech / B.E.", "Scholarship-Only Option", "Not sure yet"],
  home: {
    banners: [
      { image: "/banners/jee_banners/JEE_Scholarship_1_desktop_1920x480.webp", mobileImage: "/banners/jee_banners/JEE_Scholarship_1_mobile_800x800.webp", alt: "JEE Admission cum Scholarship Test. Register today for B.Tech scholarships", href: "/registration", cta: "Register Now" },
      { image: "/banners/jee_banners/JEE_Scholarship_2_desktop_1920x480.webp", mobileImage: "/banners/jee_banners/JEE_Scholarship_2_mobile_800x800.webp", alt: "B.Tech at top Delhi-NCR colleges. CSE, AI and ML, AI and DS, ECE and more", href: "/portal/syllabus", cta: "View Details" },
      { image: "/banners/jee_banners/JEE_Scholarship_3_desktop_1920x480.webp", mobileImage: "/banners/jee_banners/JEE_Scholarship_3_mobile_800x800.webp", alt: "Scholarship up to your merit. Free guidance and counselling", href: "/registration", cta: "Register Now" },
      { image: "/banners/jee_banners/JEE_Scholarship_4_desktop_1920x480.webp", mobileImage: "/banners/jee_banners/JEE_Scholarship_4_mobile_800x800.webp", alt: "Online registration in minutes. Start your JEE scholarship journey", href: "/registration", cta: "Start Registration" },
    ],
    promo: { name: "Guidance Shiksha - Admission Consultancy", text: "Not sure which college or course to choose? Talk to our admission counsellors.", cta: { label: "Get free admission counselling", href: "https://guidanceshiksha.in" }, external: true, image: "/promo/jee-guidance-counselling-strip-desktop.webp", mobileImage: "/promo/jee-guidance-counselling-strip-mobile.webp", alt: "Need help choosing a college? Get free admission counselling from Guidance Shiksha" },
    countdown: {
      label: "JEE Scholarship Test: registration closes in",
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
          label: "Scholarship Updates", sources: ["JEE Scholarship"], viewAll: { label: "View all notices", href: "/notices" },
          fallback: [
            { title: "Exam date: To be announced", href: "/registration", source: "JEE Scholarship" },
            { title: "Scholarship slabs: To be announced", href: "/registration", source: "JEE Scholarship" },
          ],
        },
        { label: "NTA / JEE-Main Notices", sources: ["NTA"], viewAll: { label: "View all notices", href: "/notices" }, fallback: [{"title":"NTA: JEE (Main) official notices and information bulletin","href":"https://jeemain.nta.nic.in","source":"NTA"}] },
      ],
    },
    about: {
      heading: { title: "About the JEE Scholarship Test", subtitle: "Joint Entrance Exam Admission cum Scholarship Test 2026" },
      paragraphs: [
        "The Joint Entrance Exam Admission cum Scholarship Test gives Class 12 students an opportunity to earn a merit-based scholarship while seeking admission to B.Tech / B.E. programmes. The test follows the JEE Main syllabus and is held online.",
        "It is a private admission cum scholarship test and is not conducted by the NTA or any university. Scholarship slabs and dates will be announced on this website.",
      ],
      highlights: ["3 hours, 90 MCQs", "Merit-based, no category reservation", "Simple online registration", "Open to Class 12 passed or appearing in 2026"],
      cta: { label: "Register for the test", href: "/registration" },
      imageLabel: "JEE Scholarship | Test 2026",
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
      { icon: "cap", title: "Apply course", text: "Select the course you want to apply for." },
      { icon: "upload", title: "Photo & signature", text: "Upload your passport photograph and signature." },
      { icon: "wallet", title: "Pay registration fee", text: "Pay the registration fee online and submit. Save your application number, print the form and receipt." },
    ],
    scholarshipHeading: { title: "Scholarship Tests", subtitle: "Admission cum scholarship tests by the same organisers" },
    scholarships: [JEE_STRIP_OWN, CUET_STRIP],
    testimonialsHeading: { title: "What Students & Parents Say", subtitle: "Reviews from our community" },
    testimonials: PLACEHOLDER_TESTIMONIALS,
    participatingInstitutes: PARTICIPATING_INSTITUTES,
    institutesHeading: { title: "Participating Institutes", subtitle: "Institutes in Delhi and Delhi-NCR (IPU, private and deemed)" },
    newsHeading: { title: "Latest News & Blog", subtitle: "Guides and updates" },
    socialHeading: { title: "Follow Us", subtitle: "Stay connected for updates" },
    faqHeading: { title: "FAQs & Downloads" },
    faqs: [
      { q: "Who can apply?", a: "Indian citizens who have passed Class 12 or are appearing in 2026, mainly for B.Tech / B.E. Students already enrolled can use the Scholarship-Only Option." },
      { q: "Is there an age limit?", a: "There is no strict upper age limit." },
      { q: "What is the test pattern?", a: "A 3-hour online test with 90 multiple-choice questions, following the JEE Main syllabus." },
      { q: "What is the fee and how can I pay?", a: "There is a registration fee, payable online by net banking, debit or credit card, or UPI. The amount is shown in the instructions and on the payment page." },
      { q: "Which documents do I need?", a: "Aadhaar or school ID, latest marksheet, passport-size photograph and signature. Enrolled students also need admission proof; EWS candidates need an income certificate." },
      { q: "Can one email or mobile number be used for several candidates?", a: "No. Each candidate must use a unique email address and mobile number." },
      { q: "Can I change my data after submitting?", a: "Please check all details before submitting. Contact support if you need a correction." },
      { q: "Money was debited but I got no confirmation. What now?", a: "Contact us with your transaction details. Do not pay again until we confirm the status." },
      { q: "When are the exam date and scholarship slabs?", a: `${TBA}. They will be published on this website.` },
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
    sisterSites: [{ label: "CUET Scholarship", url: "https://cuetscholarship.com" }],
  },
  lang: "en-IN",
};
