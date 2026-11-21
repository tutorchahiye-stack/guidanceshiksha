import type { ProgrammeGroup } from "./colleges";

export type CourseCategory = {
  slug: string;
  title: string;
  group: ProgrammeGroup;
  summary: string;
  programmes: string[];
  eligibility: string;
  sites: ("guidance" | "jee" | "cuet")[];
};

export const COURSE_CATEGORIES: CourseCategory[] = [
  { slug: "engineering", title: "Engineering & Technology", group: "Engineering", summary: "Four-year undergraduate programmes in core and emerging engineering branches.", programmes: ["B.Tech Computer Science & Engineering", "B.Tech Information Technology", "B.Tech Electronics & Communication", "B.Tech Electrical", "B.Tech Mechanical", "B.Tech Civil", "B.Tech AI & Data Science"], eligibility: "Class 12 with Physics and Mathematics; entrance score (JEE Main / CUET / university test) as per the institution.", sites: ["guidance", "jee"] },
  { slug: "management", title: "Management", group: "Management", summary: "Undergraduate and postgraduate business programmes.", programmes: ["BBA", "BBA (Hospitality)", "MBA", "PGDM"], eligibility: "Class 12 (any stream) for BBA; graduation for MBA with a valid management entrance score.", sites: ["guidance", "cuet"] },
  { slug: "computer-applications", title: "Computer Applications", group: "Computer Applications", summary: "Software, programming and IT-oriented programmes.", programmes: ["BCA", "MCA", "B.Sc (IT)"], eligibility: "Class 12 (Mathematics preferred for several institutions); MCA requires graduation.", sites: ["guidance", "cuet"] },
  { slug: "law", title: "Law", group: "Law", summary: "Integrated and three-year law programmes.", programmes: ["BA LL.B (Hons)", "BBA LL.B (Hons)", "LL.B"], eligibility: "Class 12 for integrated programmes; graduation for LL.B. Entrance as per the institution (e.g. CLAT / university test).", sites: ["guidance", "cuet"] },
  { slug: "media-journalism", title: "Media & Journalism", group: "Media & Journalism", summary: "Journalism, mass communication and media studies.", programmes: ["BA (Journalism & Mass Communication)", "BA (Hons) Media Studies"], eligibility: "Class 12 (any stream).", sites: ["guidance", "cuet"] },
  { slug: "commerce-humanities", title: "Commerce, Arts & Sciences", group: "Sciences & Humanities", summary: "General undergraduate degrees in commerce, arts and science streams.", programmes: ["B.Com", "B.Com (Hons)", "BA (Hons)", "B.Sc"], eligibility: "Class 12 in the relevant stream; CUET (UG) score is accepted by several universities.", sites: ["guidance", "cuet"] },
  { slug: "pharmacy", title: "Pharmacy & Health Sciences", group: "Pharmacy", summary: "Pharmacy and allied health programmes. Medical (MBBS/BDS) admission is through NEET counselling only.", programmes: ["B.Pharm", "D.Pharm"], eligibility: "Class 12 with Physics, Chemistry and Biology/Mathematics as per the institution.", sites: ["guidance"] },
  { slug: "education", title: "Education", group: "Education", summary: "Teacher-education programmes.", programmes: ["B.Ed", "B.El.Ed", "Integrated B.A. B.Ed"], eligibility: "As prescribed by the regulating council and the institution.", sites: ["guidance"] },
];

export function coursesForSite(key: "guidance" | "jee" | "cuet") {
  return COURSE_CATEGORIES.filter((c) => c.sites.includes(key));
}

// ---------------------------------------------------------------------------------------------
// Department-wise course catalogue (used by /courses). Curated, short entries; the page also merges
// in programme names found in the college data. Eligibility is indicative; verify on official sites.
import type { Department } from "./colleges";

export type DeptCourse = { name: string; level: "UG" | "PG" | "Diploma" | "PhD" };
export type DeptInfo = {
  dept: Department;
  blurb: string;
  eligibility: string;
  exams: { label: string; slug: string }[];
  courses: DeptCourse[];
};

export const DEPT_INFO: DeptInfo[] = [
  {
    dept: "Engineering & Technology",
    blurb: "Core and emerging engineering branches at degree, diploma and postgraduate level.",
    eligibility: "Class 12 with Physics, Chemistry and Mathematics for B.Tech; Class 10 for most diplomas; B.E./B.Tech for M.Tech.",
    exams: [{ label: "JEE Main", slug: "jee-main" }],
    courses: [
      { name: "B.Tech (Computer Science & Engineering)", level: "UG" },
      { name: "B.Tech (Information Technology)", level: "UG" },
      { name: "B.Tech (Electronics & Communication)", level: "UG" },
      { name: "B.Tech (Electrical Engineering)", level: "UG" },
      { name: "B.Tech (Mechanical Engineering)", level: "UG" },
      { name: "B.Tech (Civil Engineering)", level: "UG" },
      { name: "B.Tech (AI & Machine Learning)", level: "UG" },
      { name: "B.Tech (Data Science)", level: "UG" },
      { name: "M.Tech", level: "PG" },
      { name: "Diploma in Engineering", level: "Diploma" },
    ],
  },
  {
    dept: "Medical & Allied Sciences",
    blurb: "Pharmacy, nursing, physiotherapy and allied health programmes. MBBS/BDS admission is only through NEET-UG counselling.",
    eligibility: "Class 12 with Physics, Chemistry and Biology (or Mathematics for some pharmacy courses); NEET-UG for MBBS, BDS and several allied courses.",
    exams: [{ label: "NEET-UG", slug: "neet-ug" }],
    courses: [
      { name: "MBBS", level: "UG" },
      { name: "BDS", level: "UG" },
      { name: "B.Pharm", level: "UG" },
      { name: "D.Pharm", level: "Diploma" },
      { name: "B.Sc Nursing", level: "UG" },
      { name: "BPT (Physiotherapy)", level: "UG" },
      { name: "B.Sc Medical Laboratory Technology", level: "UG" },
      { name: "M.Pharm", level: "PG" },
    ],
  },
  {
    dept: "Management",
    blurb: "Business and management programmes from BBA to MBA and PGDM.",
    eligibility: "Class 12 (any stream) for BBA; bachelor's degree for MBA/PGDM with a valid entrance score where required.",
    exams: [{ label: "IPU CET", slug: "ipu-cet" }, { label: "CUET-UG", slug: "cuet-ug" }, { label: "CAT", slug: "cat" }, { label: "MAT / CMAT", slug: "mat-cmat" }],
    courses: [
      { name: "BBA", level: "UG" },
      { name: "BBA (Hons)", level: "UG" },
      { name: "BMS", level: "UG" },
      { name: "MBA", level: "PG" },
      { name: "PGDM", level: "PG" },
      { name: "Executive MBA", level: "PG" },
    ],
  },
  {
    dept: "Law",
    blurb: "Integrated five-year law degrees and the three-year LL.B, plus LL.M.",
    eligibility: "Class 12 for integrated programmes; a bachelor's degree for the 3-year LL.B; LL.B for LL.M.",
    exams: [{ label: "CLAT", slug: "clat" }, { label: "IPU CET", slug: "ipu-cet" }, { label: "LSAT India", slug: "lsat-india" }],
    courses: [
      { name: "BA LL.B (Hons)", level: "UG" },
      { name: "BBA LL.B (Hons)", level: "UG" },
      { name: "B.Com LL.B (Hons)", level: "UG" },
      { name: "LL.B (3 years)", level: "UG" },
      { name: "LL.M", level: "PG" },
    ],
  },
  {
    dept: "Computer Applications & IT",
    blurb: "Software, programming, data and IT-oriented programmes.",
    eligibility: "Class 12 (Mathematics preferred by many institutions) for BCA/B.Sc; bachelor's degree for MCA/M.Sc.",
    exams: [{ label: "IPU CET", slug: "ipu-cet" }, { label: "CUET-UG", slug: "cuet-ug" }, { label: "CUET-PG", slug: "cuet-pg" }],
    courses: [
      { name: "BCA", level: "UG" },
      { name: "B.Sc (Computer Science)", level: "UG" },
      { name: "B.Sc (Information Technology)", level: "UG" },
      { name: "MCA", level: "PG" },
      { name: "M.Sc (Computer Science)", level: "PG" },
    ],
  },
  {
    dept: "Education",
    blurb: "Teacher-education programmes regulated by the NCTE.",
    eligibility: "As prescribed by NCTE and the university: Class 12 for integrated and D.El.Ed; a bachelor's degree for B.Ed.",
    exams: [{ label: "IPU CET", slug: "ipu-cet" }],
    courses: [
      { name: "B.Ed", level: "UG" },
      { name: "D.El.Ed", level: "Diploma" },
      { name: "Integrated B.A. B.Ed", level: "UG" },
      { name: "B.P.Ed", level: "UG" },
      { name: "M.Ed", level: "PG" },
    ],
  },
  {
    dept: "Journalism & Media",
    blurb: "Journalism, mass communication, film and digital media programmes.",
    eligibility: "Class 12 (any stream) for UG; a bachelor's degree for PG.",
    exams: [{ label: "IPU CET", slug: "ipu-cet" }, { label: "CUET-UG", slug: "cuet-ug" }],
    courses: [
      { name: "BA (Journalism & Mass Communication)", level: "UG" },
      { name: "BA (Hons) Media Studies", level: "UG" },
      { name: "MA (Journalism & Mass Communication)", level: "PG" },
      { name: "PG Diploma in Journalism", level: "Diploma" },
    ],
  },
  {
    dept: "Design & Architecture",
    blurb: "Architecture, product, fashion and interior design programmes.",
    eligibility: "Class 12 (Mathematics for B.Arch) with NATA/JEE Main Paper 2 for B.Arch; design entrance tests (UCEED, NID, institute tests) for B.Des.",
    exams: [{ label: "NATA", slug: "nata" }, { label: "UCEED", slug: "uceed" }],
    courses: [
      { name: "B.Arch", level: "UG" },
      { name: "B.Des", level: "UG" },
      { name: "B.Des (Fashion Design)", level: "UG" },
      { name: "Interior Design (Diploma/Degree)", level: "UG" },
      { name: "M.Des", level: "PG" },
    ],
  },
  {
    dept: "Hospitality & Tourism",
    blurb: "Hotel management, culinary arts and tourism programmes.",
    eligibility: "Class 12 (any stream); NCHM JEE for the NCHM-affiliated B.Sc Hospitality & Hotel Administration.",
    exams: [{ label: "NCHM JEE", slug: "nchm-jee" }],
    courses: [
      { name: "B.Sc Hospitality & Hotel Administration", level: "UG" },
      { name: "BBA (Hospitality)", level: "UG" },
      { name: "BA (Tourism)", level: "UG" },
      { name: "Diploma in Food Production", level: "Diploma" },
      { name: "MBA (Hospitality / Tourism)", level: "PG" },
    ],
  },
  {
    dept: "Commerce & Arts",
    blurb: "General degrees in commerce, humanities, social sciences and sciences.",
    eligibility: "Class 12 in the relevant stream; CUET-UG scores are used by central universities; many private universities admit on merit or their own test.",
    exams: [{ label: "CUET-UG", slug: "cuet-ug" }, { label: "CUET-PG", slug: "cuet-pg" }],
    courses: [
      { name: "B.Com (Hons)", level: "UG" },
      { name: "BA (Hons) Economics", level: "UG" },
      { name: "BA (Hons) English", level: "UG" },
      { name: "BA (Hons) Psychology", level: "UG" },
      { name: "B.Sc (Hons)", level: "UG" },
      { name: "M.Com", level: "PG" },
      { name: "MA", level: "PG" },
    ],
  },
  {
    dept: "Other",
    blurb: "Vocational, diploma and research programmes that do not fall under the departments above.",
    eligibility: "Varies by programme; check with the institution.",
    exams: [],
    courses: [
      { name: "B.Voc", level: "UG" },
      { name: "Diploma programmes", level: "Diploma" },
      { name: "Ph.D (various disciplines)", level: "PhD" },
    ],
  },
];
