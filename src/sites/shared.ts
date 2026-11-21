import type { ParticipatingInstitute, CourseDept, NavItem, ScholarshipStrip, Testimonial } from "./types";

/** Department slugs used across /courses#<slug> and /colleges?dept=<slug>. Keep in sync with the courses/colleges data. */
export const DEPT = {
  engineering: "engineering",
  medical: "medical-allied",
  management: "management",
  law: "law",
  computer: "computer-applications",
  education: "education",
  media: "journalism-media",
  design: "design-architecture",
} as const;

const BRANCHES: [string, string][] = [
  ["CSE", "cse"], ["IT", "it"], ["ECE", "ece"], ["EEE", "eee"], ["Mechanical", "mechanical"], ["Civil", "civil"], ["AI & DS", "ai-ds"],
];

const deptLinks = (group: "ncr" | "deemed"): NavItem[] => [
  { label: "Engineering", href: `/colleges?group=${group}&dept=${DEPT.engineering}` },
  { label: "Medical & Allied Sciences", href: `/colleges?group=${group}&dept=${DEPT.medical}` },
  { label: "Management", href: `/colleges?group=${group}&dept=${DEPT.management}` },
  { label: "Law", href: `/colleges?group=${group}&dept=${DEPT.law}` },
];

/** Shared main menu. `portal` adds the Exam Portal dropdown (jee / cuet sites). */
export function buildNav(portal: boolean): NavItem[] {
  const IPU = "IPU Affiliated Colleges";
  const NCR = "Delhi-NCR Private Colleges";
  const DEEMED = "Deemed Universities";
  const nav: NavItem[] = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    {
      label: "Colleges",
      href: "/colleges",
      children: [
        {
          group: IPU, label: "B.Tech Colleges", href: `/colleges?group=ipu&dept=${DEPT.engineering}`,
          children: BRANCHES.map(([l, b]) => ({ label: l, href: `/colleges?group=ipu&dept=${DEPT.engineering}&branch=${b}` })),
        },
        { group: IPU, label: "Computer Applications & IT", href: `/colleges?group=ipu&dept=${DEPT.computer}` },
        { group: IPU, label: "Management", href: `/colleges?group=ipu&dept=${DEPT.management}` },
        { group: IPU, label: "Law", href: `/colleges?group=ipu&dept=${DEPT.law}` },
        { group: IPU, label: "Medical & Allied Sciences", href: `/colleges?group=ipu&dept=${DEPT.medical}` },
        { group: IPU, label: "All IPU colleges", href: "/colleges?group=ipu" },
        ...deptLinks("ncr").map((c) => ({ ...c, group: NCR })),
        { group: NCR, label: "All Delhi-NCR private colleges", href: "/colleges?group=ncr" },
        ...deptLinks("deemed").map((c) => ({ ...c, group: DEEMED })),
        { group: DEEMED, label: "All deemed universities", href: "/colleges?group=deemed" },
      ],
    },
    {
      label: "Courses",
      href: "/courses",
      children: [
        { label: "Engineering", href: `/courses#${DEPT.engineering}` },
        { label: "Medical & Allied Sciences", href: `/courses#${DEPT.medical}` },
        { label: "Management", href: `/courses#${DEPT.management}` },
        { label: "Law", href: `/courses#${DEPT.law}` },
        { label: "Computer Applications & IT", href: `/courses#${DEPT.computer}` },
        { label: "Education", href: `/courses#${DEPT.education}` },
        { label: "Journalism & Media", href: `/courses#${DEPT.media}` },
        { label: "Design & Architecture", href: `/courses#${DEPT.design}` },
        { label: "All courses", href: "/courses" },
      ],
    },
    {
      label: "Admission",
      href: "/admission/process",
      children: [
        { label: "Registration", href: "/registration" },
        { label: "Admission Process", href: "/admission/process" },
        { label: "Fee Structure", href: "/admission/fee-structure" },
        { label: "Instructions & Documents", href: "/admission/instructions" },
        { label: "Scholarships", href: "/scholarships" },
        { label: "FAQ", href: "/faq" },
        { label: "Downloads", href: "/downloads" },
      ],
    },
    {
      label: "Exams",
      href: "/exams",
      children: [
        { label: "JEE Main", href: "/exams/jee-main" },
        { label: "CUET (UG)", href: "/exams/cuet-ug" },
        { label: "IPU CET", href: "/exams/ipu-cet" },
        { label: "NEET (UG)", href: "/exams/neet-ug" },
        { label: "CLAT", href: "/exams/clat" },
        { label: "CAT", href: "/exams/cat" },
        { label: "All exams", href: "/exams" },
      ],
    },
    { label: "Notices & News", href: "/notices", children: [{ label: "Notices", href: "/notices" }, { label: "News & Blog", href: "/news" }] },
    { label: "Contact", href: "/contact" },
  ];
  if (portal) {
    nav.splice(nav.length - 1, 0, {
      label: "Exam Portal",
      href: "/portal/admit-card",
      children: [
        { label: "Admit Card", href: "/portal/admit-card" },
        { label: "Mock Test", href: "/portal/mock-test" },
        { label: "Syllabus & Pattern", href: "/portal/syllabus" },
        { label: "Result", href: "/portal/result" },
        { label: "Scholarship", href: "/portal/scholarship" },
      ],
    });
  }
  return nav;
}

export const COURSE_DEPTS: CourseDept[] = [
  { slug: DEPT.engineering, title: "Engineering", icon: "tool", courses: ["B.Tech CSE", "B.Tech IT", "B.Tech ECE", "B.Tech Mechanical", "B.Tech Civil"] },
  { slug: DEPT.medical, title: "Medical & Allied Sciences", icon: "pill", courses: ["B.Pharm", "BPT", "B.Sc Nursing", "B.Sc MLT", "BMRIT"] },
  { slug: DEPT.management, title: "Management", icon: "brief", courses: ["BBA", "BBA (Hospitality)", "MBA", "PGDM"] },
  { slug: DEPT.law, title: "Law", icon: "bank", courses: ["BA LL.B (Hons)", "BBA LL.B (Hons)", "LL.B", "LL.M"] },
  { slug: DEPT.computer, title: "Computer Applications & IT", icon: "cog", courses: ["BCA", "MCA", "B.Sc (IT)", "B.Sc (CS)"] },
  { slug: DEPT.education, title: "Education", icon: "book", courses: ["B.Ed", "B.El.Ed", "Integrated B.A. B.Ed"] },
  { slug: DEPT.media, title: "Journalism & Media", icon: "mic", courses: ["BJMC", "BA (Journalism & Mass Comm.)", "MJMC"] },
  { slug: DEPT.design, title: "Design & Architecture", icon: "spark", courses: ["B.Des", "B.Arch", "Interior Design", "Fashion Design"] },
];

export const ADMISSION_STEPS = [
  { icon: "userplus", title: "Register", text: "Fill the short registration or enquiry form with your course interest." },
  { icon: "chat", title: "Get counselled", text: "Our adviser reviews your profile and shortlists suitable colleges." },
  { icon: "filecheck", title: "Apply with support", text: "We guide you through forms, documents and official counselling steps." },
  { icon: "cap", title: "Confirm admission", text: "Finalise your seat on official channels and begin your college journey." },
];

export const CUET_STRIP: ScholarshipStrip = {
  name: "CUET Scholarship", icon: "award", tone: "navy", href: "https://www.cuetscholarship.com", cta: "Visit CUET Scholarship",
  text: "Common University Admission cum Scholarship Test for undergraduate programmes.",
};
export const JEE_STRIP: ScholarshipStrip = {
  name: "JEE Scholarship", icon: "trophy", tone: "red", href: "https://www.jeescholarship.com", cta: "Visit JEE Scholarship",
  text: "Joint Entrance Exam Admission cum Scholarship Test for B.Tech / B.E. programmes.",
};

export const DOWNLOADS = [
  { label: "Admission Brochure", href: "/downloads" },
  { label: "Application Form (PDF)", href: "/downloads" },
  { label: "Fee Structure", href: "/downloads" },
  { label: "Syllabus & Exam Pattern", href: "/downloads" },
  { label: "Official IPU Notices", href: "/downloads" },
];

export const PLACEHOLDER_TESTIMONIALS: Testimonial[] = [
  // TODO: replace placeholders with real, consented reviews before launch
  { name: "Student name", role: "Course, College (TODO)", text: "Placeholder review. Add a real student review here.", todo: true, rating: 5 },
  { name: "Parent name", role: "Parent of student (TODO)", text: "Placeholder review. Add a real parent review here.", todo: true, rating: 5 },
  { name: "Student name", role: "Course, College (TODO)", text: "Placeholder review. Add a real student review here.", todo: true, rating: 5 },
];

export const FOOTER_LINKS: NavItem[] = [
  { label: "About Us", href: "/about" },
  { label: "Colleges", href: "/colleges" },
  { label: "Courses", href: "/courses" },
  { label: "Exams", href: "/exams" },
  { label: "Admission Process", href: "/admission/process" },
  { label: "Notices & News", href: "/notices" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

export const FOOTER_CATEGORIES = [
  { label: "Engineering", href: "/courses#engineering", icon: "tool" },
  { label: "Medical & Allied Sciences", href: "/courses#medical-allied", icon: "pill" },
  { label: "Management", href: "/courses#management", icon: "brief" },
  { label: "Law", href: "/courses#law", icon: "bank" },
  { label: "Computer Applications & IT", href: "/courses#computer-applications", icon: "cog" },
  { label: "Education", href: "/courses#education", icon: "book" },
  { label: "Journalism & Media", href: "/courses#journalism-media", icon: "mic" },
  { label: "Design & Architecture", href: "/courses#design-architecture", icon: "spark" },
];

// TODO(owner): replace with confirmed partner list. Placeholder only: well-known IPU / NCR institutes from our directory, NOT confirmed partners.
// To add a logo: drop public/institutes/<slug>.webp and add `logo: "/institutes/<slug>.webp"`.
export const PARTICIPATING_INSTITUTES: ParticipatingInstitute[] = [
  { name: "Maharaja Agrasen Institute of Technology", slug: "mait-delhi", city: "Delhi" },
  { name: "Maharaja Surajmal Institute of Technology", slug: "msit-delhi", city: "Delhi" },
  { name: "Bhagwan Parshuram Institute of Technology", slug: "bpit-delhi", city: "Delhi" },
  { name: "Bharati Vidyapeeth's College of Engineering", slug: "bvcoe-delhi", city: "Delhi" },
  { name: "Vivekananda Institute of Professional Studies", slug: "vips-delhi", city: "Delhi" },
  { name: "Jagan Institute of Management Studies", slug: "jims-rohini", city: "Delhi" },
  { name: "Guru Tegh Bahadur Institute of Technology", slug: "gtbit-delhi", city: "Delhi" },
  { name: "Amity University", slug: "amity-university-noida", city: "Noida" },
  { name: "Jaypee Institute of Information Technology", slug: "jiit-noida", city: "Noida" },
  { name: "Sharda University", slug: "sharda-university", city: "Greater Noida" },
  { name: "Galgotias University", slug: "galgotias-university", city: "Greater Noida" },
  { name: "K.R. Mangalam University", slug: "krmangalam-university", city: "Gurugram" },
];
