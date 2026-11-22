import type { SiteConfig, ParticipatingInstitute, CourseDept, NavItem, MegaColumn, CatalogScope, ScholarshipStrip, Testimonial } from "./types";
import { deptInScope, scopeSlug } from "@/lib/catalog-scope";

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

/** Plain data the menus are built from. Loaded from the DB by components/layout/chrome-data.ts; DEFAULT_CATALOG is the static fallback. */
export type NavCatalog = {
  departments: { title: string; slug: string; courses: { name: string; level?: string }[] }[];
  cities: { name: string; slug: string; count: number }[];
  topColleges: { name: string; slug: string }[];
  exams: { slug: string; name: string; group: string }[];
};

const D = (title: string, courses: string[]) => ({ title, slug: scopeSlug(title), courses: courses.map((name) => ({ name, level: "UG" })) });
export const DEFAULT_CATALOG: NavCatalog = {
  departments: [
    D("Engineering & Technology", ["B.Tech CSE", "B.Tech IT", "B.Tech ECE", "B.Tech Mechanical", "B.Tech Civil", "B.Tech AI & DS"]),
    D("Management", ["BBA", "BBA (Hospitality)", "MBA", "PGDM"]),
    D("Computer Applications & IT", ["BCA", "MCA", "B.Sc (IT)", "B.Sc (CS)"]),
    D("Law", ["BA LL.B (Hons)", "BBA LL.B (Hons)", "LL.B", "LL.M"]),
    D("Medical & Allied Sciences", ["B.Pharm", "BPT", "B.Sc Nursing", "B.Sc MLT", "BMRIT"]),
    D("Education", ["B.Ed", "B.El.Ed", "Integrated B.A. B.Ed"]),
    D("Journalism & Media", ["BJMC", "BA (Journalism & Mass Comm.)", "MJMC"]),
    D("Design & Architecture", ["B.Des", "B.Arch", "Interior Design", "Fashion Design"]),
  ],
  cities: ["Delhi", "Noida", "Greater Noida", "Gurugram", "Ghaziabad", "Faridabad"].map((name) => ({ name, slug: scopeSlug(name), count: 0 })),
  topColleges: [],
  exams: [
    { slug: "jee-main", name: "JEE Main", group: "Engineering & Architecture" },
    { slug: "cuet-ug", name: "CUET (UG)", group: "University Admissions" },
    { slug: "ipu-cet", name: "IPU CET", group: "University Admissions" },
    { slug: "neet-ug", name: "NEET (UG)", group: "Medical" },
    { slug: "clat", name: "CLAT", group: "Law" },
    { slug: "cat", name: "CAT", group: "Management" },
    { slug: "mat-cmat", name: "MAT / CMAT", group: "Management" },
  ],
};

const EXAM_COLUMN: Record<string, string> = {
  "Engineering & Architecture": "Engineering", "University Admissions": "UG & University", Medical: "Medical", Law: "Law", Management: "Management", "Hospitality & Design": "Design & Hospitality",
};
const EXAM_DEPTS: Record<string, string[]> = {
  "Engineering & Architecture": ["Engineering & Technology", "Design & Architecture"], Medical: ["Medical & Allied Sciences"], Law: ["Law"], Management: ["Management"], "Hospitality & Design": ["Hospitality & Tourism", "Design & Architecture"],
};

/** Catalogue menus (Colleges / Courses / Exams) built from `catalog`, narrowed by the site's scope. Links go to real routes. */
function catalogueMenus(cat: NavCatalog, scope: CatalogScope | undefined, cityPages: boolean): { colleges: NavItem; courses: NavItem; exams: NavItem } {
  const depts = cat.departments.filter((d) => deptInScope(d.title, scope));
  const single = scope?.departments?.length === 1 && depts[0] ? depts[0].slug : "";
  const dq = single ? `&dept=${single}` : "";
  const isEng = (slug: string) => slug.startsWith("engineering");

  const colleges: NavItem = {
    label: "Colleges", href: "/colleges",
    mega: {
      cols: 4,
      columns: [
        {
          title: "By category",
          links: [
            { label: "IPU Affiliated Colleges", href: `/colleges?group=ipu${dq}` },
            { label: "Delhi-NCR Private Colleges", href: `/colleges?group=ncr${dq}` },
            { label: "Deemed Universities", href: `/colleges?group=deemed${dq}` },
          ],
        },
        {
          title: "By department",
          links: depts.slice(0, 9).map((d) => ({
            label: d.title, href: `/colleges?dept=${d.slug}`,
            sub: isEng(d.slug) ? BRANCHES.map(([l, b]) => ({ label: l, href: `/colleges?dept=${d.slug}&branch=${b}` })) : undefined,
          })),
        },
        {
          title: "By city",
          links: cat.cities.slice(0, 8).map((c) => ({ label: c.name, href: cityPages && c.count >= 3 ? `/colleges/city/${c.slug}` : `/colleges?city=${encodeURIComponent(c.name)}${dq}` })),
        },
        ...(cat.topColleges.length ? [{ title: "Top colleges", links: cat.topColleges.slice(0, 8).map((c) => ({ label: c.name, href: `/colleges/${c.slug}` })) }] : []),
      ],
      foot: [{ label: "View all colleges", href: "/colleges" }, { label: "Check eligibility by exam", href: "/exams" }],
    },
  };

  // Few departments (e.g. JEE = engineering only): spread the courses of each over several columns instead of one thin column.
  const courseCols: MegaColumn[] = [];
  const few = depts.length <= 3;
  const chunk = few ? 6 : 5;
  for (const d of depts.slice(0, 9)) {
    const links = d.courses.slice(0, few ? 18 : 5).map((c) => ({ label: c.name, href: `/colleges?course=${encodeURIComponent(c.name)}` }));
    for (let i = 0; i < Math.max(links.length, 1); i += chunk) courseCols.push({ title: i === 0 ? d.title : "", href: `/courses#${d.slug}`, links: links.slice(i, i + chunk) });
  }
  const courses: NavItem = {
    label: "Courses", href: "/courses",
    mega: { cols: few ? Math.min(courseCols.length, 3) || 1 : 3, columns: courseCols, foot: [{ label: "All courses", href: "/courses" }, { label: "Find colleges by course", href: "/colleges" }] },
  };

  const byGroup = new Map<string, { slug: string; name: string }[]>();
  const allowed = cat.exams.filter((e) => {
    const ds = EXAM_DEPTS[e.group];
    if (scope?.departments?.length && ds && !ds.some((x) => deptInScope(x, scope))) return false;
    if (scope?.levels?.length && !scope.levels.some((l) => l.toLowerCase() === "pg") && /(^|-)pg(-|$)/.test(e.slug)) return false;
    return true;
  });
  for (const e of allowed) byGroup.set(e.group, [...(byGroup.get(e.group) ?? []), { slug: e.slug, name: e.name }]);
  const exams: NavItem = {
    label: "Exams", href: "/exams",
    mega: {
      cols: 4,
      columns: [...byGroup.entries()].map(([g, list]) => ({ title: EXAM_COLUMN[g] ?? g, links: list.slice(0, 7).map((e) => ({ label: e.name, href: `/exams/${e.slug}` })) })),
      foot: [{ label: "All exams", href: "/exams" }],
    },
  };
  return { colleges, courses, exams };
}

/**
 * Shared main menu. `portal` adds the Exam Portal dropdown (jee / cuet sites). `catalog` (DB data) and `scope` drive the
 * Colleges / Courses / Exams mega menus; without a catalog the static DEFAULT_CATALOG is used. `cityPages` = /colleges/city/<slug> exists (guidance only).
 */
export function buildNav(portal: boolean, scope?: CatalogScope, catalog: NavCatalog = DEFAULT_CATALOG, cityPages = false): NavItem[] {
  const m = catalogueMenus(catalog, scope, cityPages);
  const nav: NavItem[] = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    m.colleges,
    m.courses,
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
    m.exams,
    {
      label: "Notices & News",
      href: "/notices",
      children: [
        { label: "IPU Notices", href: "/notices?tab=ipu" },
        { label: "Guidance Notices", href: "/notices?tab=guidance" },
        { label: "News", href: "/news" },
        { label: "Blog", href: "/news" },
      ],
    },
    { label: "Contact", href: "/contact" },
  ];
  if (portal) {
    nav.splice(nav.length - 1, 0, {
      label: "Exam Portal",
      href: "/portal",
      children: [
        { label: "Portal Home", href: "/portal" },
        { label: "Important Dates", href: "/portal/dates" },
        { label: "Exam Instructions", href: "/portal/instructions" },
        { label: "Syllabus & Pattern", href: "/portal/syllabus" },
        { label: "Sample Papers", href: "/portal/sample-papers" },
        { label: "Mock Test", href: "/portal/mock-test" },
        { label: "Admit Card", href: "/portal/admit-card" },
        { label: "Exam Centre & Mode", href: "/portal/centres" },
        { label: "Answer Key", href: "/portal/answer-key" },
        { label: "Result", href: "/portal/result" },
        { label: "Score Card", href: "/portal/scorecard" },
        { label: "Scholarship", href: "/portal/scholarship" },
        { label: "Merit List", href: "/portal/merit-list" },
        { label: "Counselling & Admission", href: "/portal/counselling" },
        { label: "Helpdesk", href: "/portal/helpdesk" },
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
  { name: "Student name", role: "Course, College (TODO)", text: "The counsellors explained eligibility and documents clearly and helped me shortlist the right colleges.", todo: true, rating: 5 },
  { name: "Parent name", role: "Parent of student (TODO)", text: "Honest advice and regular updates on notices. We always knew the next step in the admission process.", todo: true, rating: 5 },
  { name: "Student name", role: "Course, College (TODO)", text: "The counsellors explained eligibility and documents clearly and helped me shortlist the right colleges.", todo: true, rating: 5 },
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

/**
 * Single head office for ALL three sites (all control runs from here). Editable later from Admin > Site > Contact.
 * TODO(owner): confirm the 2nd phone/email, WhatsApp number, office hours and the exact Google Maps link.
 */
export const HEAD_OFFICE_CONTACT: SiteConfig["contact"] = {
  phones: ["+91 88262 52305", "+91 98211 00625"],
  emails: ["info@guidanceshiksha.com", "admission@guidanceshiksha.com"],
  whatsapp: "919821100625",
  offices: [{ label: "Head Office", address: "Sunview Apartment, 62, Pocket 4, Sector 11 Dwarka, Dwarka, Delhi 110075" }],
  hours: "Mon-Sat, 10:00 AM - 7:00 PM",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Guidance+Shiksha+Sunview+Apartment+Pocket+4+Sector+11+Dwarka+Delhi+110075",
  social: [
    { name: "Facebook", url: "https://www.facebook.com/guidanceshiksha/" },
    { name: "Instagram", url: "https://www.instagram.com/guidance_shiksha" },
    { name: "LinkedIn", url: "https://www.linkedin.com/company/guidanceshiksha" },
    { name: "YouTube", url: "https://www.youtube.com/@Dr.chandra_shekhar" },
    { name: "Tumblr", url: "https://www.tumblr.com/guidanceshiksha-official" },
  ],
};
