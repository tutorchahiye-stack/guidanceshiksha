import type { SiteConfig } from "./types";
import { PARTICIPATING_INSTITUTES, ADMISSION_STEPS, COURSE_DEPTS, CUET_STRIP, DOWNLOADS, FOOTER_CATEGORIES, FOOTER_LINKS, JEE_STRIP, PLACEHOLDER_TESTIMONIALS, buildNav } from "./shared";

export const guidance: SiteConfig = {
  key: "guidance",
  domain: "guidanceshiksha.in",
  name: "Guidance Shiksha",
  shortName: "GS",
  tagline: "Admission guidance for IPU & Delhi-NCR colleges",
  theme: { navy: "#0F2A5C", navyDark: "#081C42", accent: "#D9480F", accent2: "#FFB703", bg: "#F5F8FF", blue: "#2457D6" },
  seo: {
    title: "Guidance Shiksha | IPU (GGSIPU) & Delhi-NCR College Admission Guidance",
    description:
      "Counselling for admission to GGSIPU (IPU) affiliated colleges and leading private colleges in Delhi-NCR. Compare colleges, courses and deadlines, and register for admission guidance.",
    keywords: [
      "IPU admission", "GGSIPU admission 2027", "IPU affiliated colleges", "Delhi NCR colleges", "private colleges Delhi NCR",
      "B.Tech admission Delhi", "BBA BCA admission Delhi", "college admission guidance", "Guidance Shiksha",
    ],
  },
  contact: {
    phones: ["+91 98211 00625", "+91 88262 52305", "+91 11 4276 5448", "+91 88829 29094"],
    emails: ["admission@guidanceshiksha.com", "info@guidanceshiksha.com"],
    whatsapp: "919821100625",
    offices: [
      { label: "Head Office", address: "Site-1, 613, 2nd Floor, Vikas Puri, New Delhi - 110018" },
      { label: "Dwarka Office", address: "Plot No. 21 U/G, near Dwarka Metro, Pillar 818, Hari Vihar, Kakrola, Dwarka, New Delhi - 110078" },
    ],
    // TODO: confirm office timings with the client (not published on the old site)
    hours: "Mon-Sat, 10:00 AM - 7:00 PM",
    social: [
      { name: "Facebook", url: "https://www.facebook.com/guidanceshiksha/" },
      { name: "Instagram", url: "https://www.instagram.com/guidance_shiksha" },
      { name: "LinkedIn", url: "https://www.linkedin.com/company/guidanceshiksha" },
      { name: "Medium", url: "https://medium.com/guidanceshikshasocialmedia" },
    ],
  },
  legalEntity: "GIPSM Technology India Pvt Ltd",
  disclaimer:
    "Guidance Shiksha is an independent educational information and counselling service operated by GIPSM Technology India Pvt Ltd. We are not affiliated with, endorsed by or authorised to act on behalf of GGSIPU (IPU), any university or any college. College names are used only to describe the institutions we advise on. Our guidance is advisory in nature and we do not guarantee admission, seats, scholarships or placements. Please verify every detail on the official websites (for example ipu.ac.in) before taking a decision.",
  cta: { label: "Register Now", sub: "Admissions 2027 open", href: "/registration" },
  about:
    "Guidance Shiksha, a brand of GIPSM Technology India Pvt Ltd (established March 2019), helps students and parents choose the right college and course. We focus on GGSIPU (IPU) affiliated colleges and leading private colleges across Delhi-NCR, with clear information, honest counselling and step-by-step admission support.",
  nav: buildNav(false, undefined, undefined, true),
  categories: FOOTER_CATEGORIES,
  programmes: [
    { title: "B.Tech / B.E.", icon: "tool", href: "/colleges?dept=btech", desc: "Engineering programmes in computer science, electronics, mechanical, civil and allied branches." },
    { title: "BBA & MBA", icon: "brief", href: "/colleges?dept=management", desc: "Management programmes with industry exposure, internships and placement support." },
    { title: "BCA & MCA", icon: "cog", href: "/colleges?dept=computer-applications", desc: "Computer applications degrees for software, data and IT careers." },
    { title: "Law (BA LLB / LLB)", icon: "bank", href: "/colleges?dept=law", desc: "Integrated and three-year law programmes at IPU affiliated law schools." },
    { title: "Journalism & Media", icon: "mic", href: "/colleges?dept=media", desc: "BJMC and media studies for print, digital, broadcast and communication careers." },
    { title: "Education (B.Ed)", icon: "book", href: "/colleges?dept=education", desc: "Teacher education programmes for a career in schools and academia." },
    { title: "Pharmacy & Allied Health", icon: "pill", href: "/colleges?dept=pharmacy", desc: "Pharmacy and healthcare-related undergraduate programmes." },
    { title: "Other Undergraduate Courses", icon: "cap", href: "/colleges", desc: "Explore more UG and PG options across IPU and Delhi-NCR colleges." },
  ],
  enquiryCourses: ["B.Tech / B.E.", "BBA", "MBA", "BCA", "MCA", "Law (BA LLB / LLB)", "Journalism & Media (BJMC)", "B.Ed", "Pharmacy", "Other / Not sure yet"],
  home: {
    banners: [
      { image: "/banners/guidance_banners/guidance-banner-1-desktop.webp", mobileImage: "/banners/guidance_banners/guidance-banner-1-mobile.webp", alt: "Admissions 2027 Are Open. Free counselling for IPU and Delhi-NCR colleges", href: "/registration", cta: "Register Now" },
      { image: "/banners/guidance_banners/guidance-banner-2-desktop.webp", mobileImage: "/banners/guidance_banners/guidance-banner-2-mobile.webp", alt: "IPU Affiliated Colleges. Compare courses, locations and eligibility", href: "/colleges?group=ipu", cta: "Explore Colleges" },
      { image: "/banners/guidance_banners/guidance-banner-3-desktop.webp", mobileImage: "/banners/guidance_banners/guidance-banner-3-mobile.webp", alt: "B.Tech, BBA, BCA, MBA, Law. Find the right course after 12th", href: "/courses", cta: "Explore Courses" },
      { image: "/banners/guidance_banners/guidance-banner-4-desktop.webp", mobileImage: "/banners/guidance_banners/guidance-banner-4-mobile.webp", alt: "CUET and JEE Scholarship Tests. Merit-based scholarship opportunities", href: "/scholarships", cta: "Know More" },
    ],
    countdown: {
      label: "Admissions 2027 - last date to register",
      // TODO: placeholder date. Replace with the official last date to register once confirmed.
      date: "2027-06-30T23:59:59",
      text: "Register now and get free counselling.",
      cta: { label: "Register Now", href: "/registration" },
    },
    updates: {
      heading: { title: "Latest Updates & Enquiry", subtitle: "Official notices and a quick way to reach our counsellors" },
      enquiryTitle: "Enquire Now",
      enquirySubtitle: "Tell us your course and city. Our counsellor will call you.",
      tabs: [
        {
          label: "Admission Notices", rest: true, viewAll: { label: "View all notices", href: "/notices" },
          fallback: [{ title: "NTA / CUET notices and bulletins", href: "https://cuet.nta.nic.in", source: "NTA" }],
        },
        {
          label: "IPU Notices", sources: ["IPU"], viewAll: { label: "View all notices", href: "/notices" },
          fallback: [{ title: "GGSIPU to accept CUET scores for B.Tech admission", date: "2026-01-24", href: "https://www.ipu.ac.in", source: "IPU" }],
        },
      ],
    },
    about: {
      heading: { title: "About Guidance Shiksha", subtitle: "A brand of GIPSM Technology India Pvt Ltd, since 2019" },
      paragraphs: [
        "Guidance Shiksha helps students and parents choose the right college and course. We focus on GGSIPU (IPU) affiliated colleges and leading private colleges and universities across Delhi-NCR.",
        "Our counsellors explain eligibility, documents and deadlines in plain language and support you from the first enquiry to the final admission step.",
      ],
      highlights: ["One-to-one counselling", "IPU & Delhi-NCR focus", "Official sources for notices", "Honest, advisory-only guidance"],
      cta: { label: "Read More About Us", href: "/about" },
      imageLabel: "Guidance Shiksha | Since 2019",
      image: "/about/about-us.webp",
    },
    stats: [
      { icon: "cal", value: "2019", label: "Helping students since" },
      { icon: "bank", value: "", label: "Colleges listed", auto: "colleges" },
      { icon: "users", value: "1:1", label: "Personal counselling" },
      { icon: "shield", value: "Official", label: "Sources for every notice" },
    ],
    ipuHeading: { title: "IPU Affiliated Colleges", subtitle: "Colleges affiliated to Guru Gobind Singh Indraprastha University" },
    ncrHeading: { title: "Delhi-NCR Private Colleges", subtitle: "Leading private colleges and universities across the region" },
    deemedHeading: { title: "Deemed Universities", subtitle: "Deemed-to-be universities offering a wide range of programmes" },
    coursesHeading: { title: "Popular Courses", subtitle: "Choose a department to see courses and matching colleges" },
    courseDepts: COURSE_DEPTS,
    stepsHeading: { title: "Admission Process", subtitle: "From first call to admission in four steps" },
    steps: ADMISSION_STEPS,
    scholarshipHeading: { title: "Scholarship Tests", subtitle: "Merit-based admission cum scholarship tests" },
    scholarships: [
      { ...CUET_STRIP, image: "/promo/guidance-cuet-test-strip-desktop.webp", mobileImage: "/promo/guidance-cuet-test-strip-mobile.webp", alt: "CUET Scholarship Test: admission plus scholarship for UG courses" },
      { ...JEE_STRIP, image: "/promo/guidance-jee-test-strip-desktop.webp", mobileImage: "/promo/guidance-jee-test-strip-mobile.webp", alt: "JEE Scholarship Test: B.Tech admission plus scholarship" },
    ],
    testimonialsHeading: { title: "What Students & Parents Say", subtitle: "Reviews from our community" },
    testimonials: PLACEHOLDER_TESTIMONIALS,
    participatingInstitutes: PARTICIPATING_INSTITUTES,
    institutesHeading: { title: "Participating Institutes", subtitle: "Institutes we guide students towards" },
    newsHeading: { title: "Latest News & Blog", subtitle: "Admission guides and updates" },
    socialHeading: { title: "Follow Us", subtitle: "Stay connected for updates and tips" },
    faqHeading: { title: "FAQs & Downloads" },
    faqs: [
      { q: "Is Guidance Shiksha part of IPU or any college?", a: "No. We are an independent counselling and information service. We are not affiliated with or authorised by GGSIPU or any college. We guide you to the official admission process." },
      { q: "Do you guarantee admission?", a: "No. Our service is advisory. Admission depends on eligibility, merit, seat availability and the rules of the university or college." },
      { q: "Which colleges do you cover?", a: "GGSIPU (IPU) affiliated colleges, leading private colleges in Delhi-NCR and deemed universities." },
      { q: "Who can register?", a: "Indian students aged 18 or above, or students with the consent of a parent or guardian." },
      { q: "How do I get started?", a: "Fill the registration form or the enquiry form on this page. A counsellor will contact you on the phone number you provide." },
      { q: "Are fees refundable?", a: "Please read our Refund Policy. In general, fees are non-refundable once processing has started." },
    ],
    downloads: DOWNLOADS,
    contactHeading: { title: "Get in Touch", subtitle: "Visit us, call us or send a quick message" },
    finalCta: {
      title: "Ready to plan your admission?",
      text: "Register now or talk to a counsellor. We will help you pick the right IPU or Delhi-NCR college.",
      primary: { label: "Register Now", href: "/registration" },
      secondary: { label: "Contact Us", href: "/contact" },
    },
  },
  footer: {
    usefulLinks: FOOTER_LINKS,
    policies: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms & Conditions", href: "/terms-and-conditions" },
      { label: "Refund Policy", href: "/refund-policy" },
      { label: "Disclaimer", href: "/disclaimer" },
    ],
  },
  lang: "en-IN",
};
