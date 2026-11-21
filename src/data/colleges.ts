// College directory. Primary data: src/data/colleges/{ipu,ncr,deemed}.json (written by data agents,
// see RawCollege below). The legacy 38-entry list at the bottom of this file is merged in and any
// legacy entry is dropped as soon as a JSON entry with the same slug exists.
// No placement figures, ranks or cut-offs are stored. Fees are approximate and always carry a source.
import { RAW_IPU, RAW_NCR, RAW_DEEMED } from "./colleges/index";

export type CollegeCategory = "ipu" | "ncr-private" | "deemed";
export type Ownership = "Private" | "Government" | "Deemed" | "Aided";
export type Level = "UG" | "PG" | "Diploma" | "PhD";
export type Department =
  | "Engineering & Technology"
  | "Medical & Allied Sciences"
  | "Management"
  | "Law"
  | "Computer Applications & IT"
  | "Education"
  | "Journalism & Media"
  | "Design & Architecture"
  | "Hospitality & Tourism"
  | "Commerce & Arts"
  | "Other";

export type Programme = { name: string; dept: Department; level: Level; duration?: string; intake?: string };

/** Shape of one JSON entry. */
export type RawCollege = {
  slug: string;
  name: string;
  shortName?: string;
  category: CollegeCategory;
  ownership?: Ownership;
  city?: string;
  state?: string;
  address?: string;
  established?: string | number;
  affiliation?: string;
  approvals?: string[];
  website?: string;
  programmes?: Programme[];
  approxFee?: { text: string; sourceUrl?: string } | null;
  about?: string;
  highlights?: string[];
  contact?: { phone?: string; email?: string };
  sources?: string[];
  verified?: boolean;
};

// Legacy-compatible vocabulary (still used by other modules).
export type CollegeType = "IPU Affiliated" | "NCR Private" | "Deemed University";
export type ProgrammeGroup = "Engineering" | "Management" | "Law" | "Computer Applications" | "Media & Journalism" | "Education" | "Pharmacy" | "Sciences & Humanities";

export type College = {
  slug: string;
  name: string;
  shortName: string;
  category: CollegeCategory;
  ownership: Ownership;
  city: string;
  state: string;
  address: string;
  established?: string;
  affiliation: string;
  approvals: string[];
  website?: string;
  /** Full programme records (the JSON `programmes` array). */
  programmeList: Programme[];
  approxFee: { text: string; sourceUrl?: string } | null;
  about: string;
  highlights: string[];
  contact: { phone?: string; email?: string };
  sources: string[];
  verified: boolean;
  // ---- derived / legacy-compatible ----
  /** Legacy label: "IPU Affiliated" | "NCR Private" | "Deemed University". */
  type: CollegeType;
  /** Legacy: address line without the city. */
  location: string;
  /** Legacy-compatible: plain programme names. */
  programmes: string[];
  programmeNames: string[];
  departments: Department[];
  levels: Level[];
  /** Lower bound of the approx fee in rupees, parsed from approxFee.text (undefined when unknown). */
  feeMin?: number;
  /** Legacy alias of `about`. */
  description: string;
};

export const CATEGORY_LABEL: Record<CollegeCategory, string> = {
  ipu: "IPU Affiliated",
  "ncr-private": "Delhi-NCR Private",
  deemed: "Deemed University",
};
export const CATEGORY_SHORT: Record<CollegeCategory, string> = { ipu: "IPU", "ncr-private": "NCR Private", deemed: "Deemed" };
export const GROUP_PARAM: Record<string, CollegeCategory> = { ipu: "ipu", ncr: "ncr-private", "ncr-private": "ncr-private", deemed: "deemed" };
export const GROUP_KEY: Record<CollegeCategory, string> = { ipu: "ipu", "ncr-private": "ncr", deemed: "deemed" };
const TYPE_OF: Record<CollegeCategory, CollegeType> = { ipu: "IPU Affiliated", "ncr-private": "NCR Private", deemed: "Deemed University" };

export const DEPARTMENTS: Department[] = [
  "Engineering & Technology",
  "Medical & Allied Sciences",
  "Management",
  "Law",
  "Computer Applications & IT",
  "Education",
  "Journalism & Media",
  "Design & Architecture",
  "Hospitality & Tourism",
  "Commerce & Arts",
  "Other",
];
export const LEVELS: Level[] = ["UG", "PG", "Diploma", "PhD"];
export const OWNERSHIPS: Ownership[] = ["Private", "Government", "Deemed", "Aided"];

export function slugify(s: string) {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
export function deptSlug(d: string) {
  return slugify(d);
}
export function deptFromParam(v: string | null | undefined): Department | undefined {
  if (!v) return undefined;
  const k = slugify(v);
  return DEPARTMENTS.find((d) => deptSlug(d) === k) ?? DEPARTMENTS.find((d) => deptSlug(d).startsWith(k));
}

/** Parse the lower and upper bound (rupees) out of free-text fee strings such as "Rs 1.2 - 1.8 Lakh per year". */
export function parseFee(text?: string | null): { min: number; max: number } | null {
  if (!text) return null;
  const t = text.replace(/,/g, "").toLowerCase();
  const re = /(\d+(?:\.\d+)?)\s*(crore|cr\b|lakhs?|lacs?|lpa|l\b|thousand|k\b)?(?!\s*(?:years?|yrs?|semesters?|sems?|%|months?))/g;
  const found: { v: number; u?: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) found.push({ v: parseFloat(m[1]), u: m[2] });
  if (!found.length) return null;
  const mult = (u?: string) => (!u ? 0 : /^cr/.test(u) ? 1e7 : /^(lakh|lac|lpa|l$)/.test(u) ? 1e5 : 1e3);
  const vals: number[] = [];
  for (let i = 0; i < found.length; i++) {
    let u = found[i].u;
    if (!u) {
      const next = found.slice(i + 1).find((x) => x.u);
      if (next && found[i].v < 100) u = next.u;
    }
    const k = mult(u);
    if (k) vals.push(found[i].v * k);
    else if (found[i].v >= 5000) vals.push(found[i].v);
  }
  if (!vals.length) return null;
  return { min: Math.min(...vals), max: Math.max(...vals) };
}

function deptOfLegacy(p: string): { dept: Department; level: Level } {
  const s = p.toLowerCase();
  const pg = /^(m\.?tech|mba|mca|m\.?sc|m\.?com|pgdm|m\.?a\b|ll\.?m|m\.?ed|m\.?pharm)/.test(s);
  const level: Level = pg ? "PG" : /diploma/.test(s) ? "Diploma" : /ph\.?d/.test(s) ? "PhD" : "UG";
  let dept: Department = "Other";
  if (/tech|engineering/.test(s)) dept = "Engineering & Technology";
  else if (/ll\.?b|ll\.?m/.test(s)) dept = "Law";
  else if (/bca|mca|b\.?sc \(it|computer/.test(s)) dept = "Computer Applications & IT";
  else if (/bba|mba|pgdm|management/.test(s)) dept = "Management";
  else if (/journalism|media/.test(s)) dept = "Journalism & Media";
  else if (/pharm/.test(s)) dept = "Medical & Allied Sciences";
  else if (/b\.?ed|m\.?ed/.test(s)) dept = "Education";
  else if (/des\b|arch/.test(s)) dept = "Design & Architecture";
  else if (/com|b\.?a\b|b\.?a\.|b\.?sc|m\.?sc/.test(s)) dept = "Commerce & Arts";
  return { dept, level };
}

const DEPT_TO_GROUP: Record<Department, ProgrammeGroup> = {
  "Engineering & Technology": "Engineering",
  "Medical & Allied Sciences": "Pharmacy",
  Management: "Management",
  Law: "Law",
  "Computer Applications & IT": "Computer Applications",
  Education: "Education",
  "Journalism & Media": "Media & Journalism",
  "Design & Architecture": "Sciences & Humanities",
  "Hospitality & Tourism": "Management",
  "Commerce & Arts": "Sciences & Humanities",
  Other: "Sciences & Humanities",
};
export function groupOfDept(d: Department): ProgrammeGroup {
  return DEPT_TO_GROUP[d];
}

const STATE_OF_CITY: Record<string, string> = {
  Delhi: "Delhi",
  "New Delhi": "Delhi",
  Noida: "Uttar Pradesh",
  "Greater Noida": "Uttar Pradesh",
  Ghaziabad: "Uttar Pradesh",
  Gurugram: "Haryana",
  Gurgaon: "Haryana",
  Faridabad: "Haryana",
  Sonipat: "Haryana",
};

function normalise(r: RawCollege): College {
  const category: CollegeCategory = r.category === "deemed" || r.category === "ncr-private" ? r.category : "ipu";
  const city = r.city || "Delhi";
  const programmes = (Array.isArray(r.programmes) ? r.programmes : []).filter((p) => p && p.name);
  const price = r.approxFee && r.approxFee.text ? r.approxFee : null;
  const fee = parseFee(price?.text);
  const ownership: Ownership = r.ownership ?? (category === "deemed" ? "Deemed" : "Private");
  const address = r.address || city;
  const about = r.about || "";
  return {
    slug: r.slug,
    name: r.name,
    shortName: r.shortName || r.name,
    category,
    ownership,
    city,
    state: r.state || STATE_OF_CITY[city] || "",
    address,
    established: r.established ? String(r.established) : undefined,
    affiliation: r.affiliation || "",
    approvals: r.approvals ?? [],
    website: r.website,
    programmeList: programmes,
    programmes: programmes.map((p) => p.name),
    approxFee: price,
    about,
    highlights: r.highlights ?? [],
    contact: r.contact ?? {},
    sources: r.sources ?? [],
    verified: !!r.verified,
    type: TYPE_OF[category],
    location: address.replace(new RegExp(`,?\\s*${city}\\s*$`, "i"), "") || address,
    programmeNames: programmes.map((p) => p.name),
    departments: Array.from(new Set(programmes.map((p) => p.dept))),
    levels: Array.from(new Set(programmes.map((p) => p.level))),
    feeMin: fee?.min,
    description: about,
  };
}

// ---------------------------------------------------------------- legacy list (superseded by JSON)
type LegacySeed = {
  slug: string; name: string; shortName: string; type: "IPU Affiliated" | "NCR Private";
  city: string; location: string; programmes: string[]; groups: ProgrammeGroup[];
  website?: string; accreditation?: string; description?: string; verify?: boolean;
};

const IPU_NOTE = "Affiliated to Guru Gobind Singh Indraprastha University (GGSIPU); admissions to affiliated programmes are made through the university's counselling process.";

const seeds: LegacySeed[] = [
  // ---------- GGSIPU / IPU affiliated, Delhi ----------
  { slug: "mait-delhi", name: "Maharaja Agrasen Institute of Technology", shortName: "MAIT", type: "IPU Affiliated", city: "Delhi", location: "Sector 22, Rohini", programmes: ["B.Tech (Computer Science, IT, Electronics, Electrical, Mechanical)", "MBA"], groups: ["Engineering", "Management"], website: "https://www.mait.ac.in", verify: true },
  { slug: "msit-delhi", name: "Maharaja Surajmal Institute of Technology", shortName: "MSIT", type: "IPU Affiliated", city: "Delhi", location: "C-4 Janakpuri", programmes: ["B.Tech", "BBA", "BCA", "BA (Journalism & Mass Communication)"], groups: ["Engineering", "Management", "Computer Applications", "Media & Journalism"], website: "https://www.msit.in", verify: true },
  { slug: "bpit-delhi", name: "Bhagwan Parshuram Institute of Technology", shortName: "BPIT", type: "IPU Affiliated", city: "Delhi", location: "Sector 17, Rohini", programmes: ["B.Tech", "M.Tech"], groups: ["Engineering"], website: "https://www.bpitindia.com", verify: true },
  { slug: "bvcoe-delhi", name: "Bharati Vidyapeeth's College of Engineering", shortName: "BVCOE", type: "IPU Affiliated", city: "Delhi", location: "A-4 Paschim Vihar", programmes: ["B.Tech", "M.Tech"], groups: ["Engineering"], website: "https://bvcoend.ac.in", verify: true },
  { slug: "bvicam-delhi", name: "Bharati Vidyapeeth's Institute of Computer Applications and Management", shortName: "BVICAM", type: "IPU Affiliated", city: "Delhi", location: "A-4 Paschim Vihar", programmes: ["BCA", "MCA", "MBA"], groups: ["Computer Applications", "Management"], website: "https://bvicam.in", verify: true },
  { slug: "vips-delhi", name: "Vivekananda Institute of Professional Studies", shortName: "VIPS", type: "IPU Affiliated", city: "Delhi", location: "AU Block, Pitampura", programmes: ["BBA", "BCA", "B.Com", "BA LL.B / BBA LL.B", "B.Ed", "MBA"], groups: ["Management", "Computer Applications", "Law", "Education"], website: "https://www.vips.edu", verify: true },
  { slug: "jims-rohini", name: "Jagan Institute of Management Studies", shortName: "JIMS Rohini", type: "IPU Affiliated", city: "Delhi", location: "Sector 5, Rohini", programmes: ["BBA", "BCA", "BA (Journalism & Mass Communication)", "MBA"], groups: ["Management", "Computer Applications", "Media & Journalism"], website: "https://www.jimsindia.org", verify: true },
  { slug: "gtbit-delhi", name: "Guru Tegh Bahadur Institute of Technology", shortName: "GTBIT", type: "IPU Affiliated", city: "Delhi", location: "Rajouri Garden", programmes: ["B.Tech"], groups: ["Engineering"], website: "https://www.gtbit.org", verify: true },
  { slug: "adgitm-delhi", name: "Dr. Akhilesh Das Gupta Institute of Technology & Management", shortName: "ADGITM", type: "IPU Affiliated", city: "Delhi", location: "Shastri Park", programmes: ["B.Tech", "BBA", "MBA"], groups: ["Engineering", "Management"], website: "https://www.adgitmdelhi.ac.in", verify: true },
  { slug: "hmritm-delhi", name: "HMR Institute of Technology & Management", shortName: "HMRITM", type: "IPU Affiliated", city: "Delhi", location: "Hamidpur", programmes: ["B.Tech", "BBA", "BCA"], groups: ["Engineering", "Management", "Computer Applications"], website: "https://www.hmritm.ac.in", verify: true },
  { slug: "niec-delhi", name: "Northern India Engineering College", shortName: "NIEC", type: "IPU Affiliated", city: "Delhi", location: "Shastri Park", programmes: ["B.Tech"], groups: ["Engineering"], website: "https://www.niecdelhi.ac.in", verify: true },
  { slug: "tips-delhi", name: "Trinity Institute of Professional Studies", shortName: "TIPS", type: "IPU Affiliated", city: "Delhi", location: "Sector 9, Dwarka", programmes: ["BBA", "BCA", "BA (Journalism & Mass Communication)"], groups: ["Management", "Computer Applications", "Media & Journalism"], website: "https://www.tips.edu.in", verify: true },
  { slug: "lbsim-delhi", name: "Lal Bahadur Shastri Institute of Management", shortName: "LBSIM", type: "IPU Affiliated", city: "Delhi", location: "Sector 11, Dwarka", programmes: ["BBA", "MBA"], groups: ["Management"], website: "https://www.lbsim.ac.in", verify: true },
  { slug: "bcips-delhi", name: "Banarsidas Chandiwala Institute of Professional Studies", shortName: "BCIPS", type: "IPU Affiliated", city: "Delhi", location: "Sector 11, Dwarka", programmes: ["BBA", "BCA", "B.Com", "BA (Journalism & Mass Communication)"], groups: ["Management", "Computer Applications", "Media & Journalism"], website: "https://www.bcips.ac.in", verify: true },
  { slug: "iitm-janakpuri", name: "Institute of Information Technology & Management", shortName: "IITM Janakpuri", type: "IPU Affiliated", city: "Delhi", location: "D-29 Janakpuri", programmes: ["BBA", "BCA", "MBA"], groups: ["Management", "Computer Applications"], website: "https://www.iitmjp.ac.in", verify: true },
  { slug: "dias-rohini", name: "Delhi Institute of Advanced Studies", shortName: "DIAS", type: "IPU Affiliated", city: "Delhi", location: "Sector 25, Rohini", programmes: ["BBA", "BCA", "MBA"], groups: ["Management", "Computer Applications"], website: "https://www.dias.ac.in", verify: true },
  { slug: "rdias-rohini", name: "Rukmini Devi Institute of Advanced Studies", shortName: "RDIAS", type: "IPU Affiliated", city: "Delhi", location: "Sector 9, Rohini", programmes: ["BBA", "BCA", "BA (Journalism & Mass Communication)", "MBA"], groups: ["Management", "Computer Applications", "Media & Journalism"], website: "https://www.rdias.ac.in", verify: true },
  { slug: "maims-rohini", name: "Maharaja Agrasen Institute of Management Studies", shortName: "MAIMS", type: "IPU Affiliated", city: "Delhi", location: "Sector 22, Rohini", programmes: ["BBA", "BCA", "MBA"], groups: ["Management", "Computer Applications"], website: "https://www.maims.ac.in", verify: true },
  { slug: "fimt-delhi", name: "Fairfield Institute of Management & Technology", shortName: "FIMT", type: "IPU Affiliated", city: "Delhi", location: "Kapashera", programmes: ["BBA", "BCA", "B.Tech", "BA LL.B / BBA LL.B"], groups: ["Management", "Computer Applications", "Engineering", "Law"], website: "https://www.fimt-ggsipu.org", verify: true },
  { slug: "tecnia-rohini", name: "Tecnia Institute of Advanced Studies", shortName: "TIAS", type: "IPU Affiliated", city: "Delhi", location: "Sector 16, Rohini", programmes: ["BBA", "BCA", "MBA"], groups: ["Management", "Computer Applications"], website: "https://www.tiasdelhi.com", verify: true },

  // ---------- Delhi-NCR private universities / colleges ----------
  { slug: "amity-university-noida", name: "Amity University", shortName: "Amity Noida", type: "NCR Private", city: "Noida", location: "Sector 125, Noida", programmes: ["B.Tech", "BBA", "BCA", "B.Com", "LL.B", "B.Pharm", "MBA"], groups: ["Engineering", "Management", "Computer Applications", "Law", "Pharmacy"], website: "https://www.amity.edu/noida", accreditation: "Private university established by an Act of the Uttar Pradesh legislature.", verify: true },
  { slug: "jiit-noida", name: "Jaypee Institute of Information Technology", shortName: "JIIT", type: "NCR Private", city: "Noida", location: "Sector 62, Noida", programmes: ["B.Tech", "BBA", "B.Sc", "M.Tech"], groups: ["Engineering", "Management", "Sciences & Humanities"], website: "https://www.jiit.ac.in", verify: true },
  { slug: "sharda-university", name: "Sharda University", shortName: "Sharda", type: "NCR Private", city: "Greater Noida", location: "Knowledge Park III, Greater Noida", programmes: ["B.Tech", "BBA", "BCA", "B.Pharm", "LL.B", "MBA"], groups: ["Engineering", "Management", "Computer Applications", "Pharmacy", "Law"], website: "https://www.sharda.ac.in", accreditation: "Private university established by an Act of the Uttar Pradesh legislature.", verify: true },
  { slug: "galgotias-university", name: "Galgotias University", shortName: "Galgotias", type: "NCR Private", city: "Greater Noida", location: "Yamuna Expressway, Greater Noida", programmes: ["B.Tech", "BBA", "BCA", "B.Pharm", "LL.B", "MBA"], groups: ["Engineering", "Management", "Computer Applications", "Pharmacy", "Law"], website: "https://www.galgotiasuniversity.edu.in", accreditation: "Private university established by an Act of the Uttar Pradesh legislature.", verify: true },
  { slug: "gl-bajaj-greater-noida", name: "G.L. Bajaj Institute of Technology and Management", shortName: "GL Bajaj", type: "NCR Private", city: "Greater Noida", location: "Plot 2, Knowledge Park III, Greater Noida", programmes: ["B.Tech", "MBA", "MCA"], groups: ["Engineering", "Management", "Computer Applications"], website: "https://www.glbitm.ac.in", verify: true },
  { slug: "bennett-university", name: "Bennett University", shortName: "Bennett", type: "NCR Private", city: "Greater Noida", location: "Plot 8-11, Tech Zone 2, Greater Noida", programmes: ["B.Tech", "BBA", "B.A. (Hons)", "LL.B", "MBA"], groups: ["Engineering", "Management", "Law", "Sciences & Humanities"], website: "https://www.bennett.edu.in", accreditation: "Private university established by an Act of the Uttar Pradesh legislature.", verify: true },
  { slug: "niet-greater-noida", name: "Noida Institute of Engineering and Technology", shortName: "NIET", type: "NCR Private", city: "Greater Noida", location: "Knowledge Park II, Greater Noida", programmes: ["B.Tech", "MBA", "MCA", "B.Pharm"], groups: ["Engineering", "Management", "Computer Applications", "Pharmacy"], website: "https://www.niet.co.in", verify: true },
  { slug: "shiv-nadar-university", name: "Shiv Nadar Institution of Eminence", shortName: "Shiv Nadar University", type: "NCR Private", city: "Greater Noida", location: "Dadri, Gautam Buddha Nagar", programmes: ["B.Tech", "B.Sc", "B.A.", "BBA"], groups: ["Engineering", "Sciences & Humanities", "Management"], website: "https://snu.edu.in", verify: true },
  { slug: "noida-international-university", name: "Noida International University", shortName: "NIU", type: "NCR Private", city: "Greater Noida", location: "Yamuna Expressway, Greater Noida", programmes: ["B.Tech", "BBA", "BCA", "B.Pharm", "LL.B"], groups: ["Engineering", "Management", "Computer Applications", "Pharmacy", "Law"], website: "https://www.niu.edu.in", verify: true },
  { slug: "delhi-technical-campus", name: "Delhi Technical Campus", shortName: "DTC", type: "NCR Private", city: "Greater Noida", location: "Greater Noida", programmes: ["B.Tech", "MBA"], groups: ["Engineering", "Management"], verify: true, description: "A private technical campus in Greater Noida. Please confirm the current affiliation, programmes and official website directly with the institution before applying." },
  { slug: "krmangalam-university", name: "K.R. Mangalam University", shortName: "KR Mangalam", type: "NCR Private", city: "Gurugram", location: "Sohna Road, Gurugram", programmes: ["B.Tech", "BBA", "BCA", "LL.B", "B.Com", "MBA"], groups: ["Engineering", "Management", "Computer Applications", "Law"], website: "https://www.krmangalam.edu.in", accreditation: "Private university established by an Act of the Haryana legislature.", verify: true },
  { slug: "gd-goenka-university", name: "G.D. Goenka University", shortName: "GD Goenka", type: "NCR Private", city: "Gurugram", location: "Sohna Road, Gurugram", programmes: ["B.Tech", "BBA", "LL.B", "B.Des", "MBA"], groups: ["Engineering", "Management", "Law"], website: "https://www.gdgoenkauniversity.com", verify: true },
  { slug: "the-northcap-university", name: "The NorthCap University", shortName: "NCU", type: "NCR Private", city: "Gurugram", location: "Sector 23A, Gurugram", programmes: ["B.Tech", "BBA", "B.Com", "BA (Hons)", "MBA"], groups: ["Engineering", "Management", "Sciences & Humanities"], website: "https://www.ncuindia.edu", verify: true },
  { slug: "sushant-university", name: "Sushant University", shortName: "Sushant", type: "NCR Private", city: "Gurugram", location: "Sector 55, Gurugram", programmes: ["B.Tech", "BBA", "B.Arch", "MBA"], groups: ["Engineering", "Management"], website: "https://sushantuniversity.edu.in", verify: true },
  { slug: "abes-engineering-college", name: "ABES Engineering College", shortName: "ABES EC", type: "NCR Private", city: "Ghaziabad", location: "Crossings Republik, Ghaziabad", programmes: ["B.Tech", "MBA", "MCA"], groups: ["Engineering", "Management", "Computer Applications"], website: "https://www.abes.ac.in", verify: true },
  { slug: "kiet-ghaziabad", name: "KIET Group of Institutions", shortName: "KIET", type: "NCR Private", city: "Ghaziabad", location: "Muradnagar, Ghaziabad", programmes: ["B.Tech", "MBA", "MCA", "B.Pharm"], groups: ["Engineering", "Management", "Computer Applications", "Pharmacy"], website: "https://www.kiet.edu", verify: true },
  { slug: "akgec-ghaziabad", name: "Ajay Kumar Garg Engineering College", shortName: "AKGEC", type: "NCR Private", city: "Ghaziabad", location: "27th Km Stone, NH-24, Ghaziabad", programmes: ["B.Tech", "MBA", "MCA"], groups: ["Engineering", "Management", "Computer Applications"], website: "https://www.akgec.ac.in", verify: true },
  { slug: "ims-engineering-ghaziabad", name: "IMS Engineering College", shortName: "IMS EC", type: "NCR Private", city: "Ghaziabad", location: "Adhyatmik Nagar, NH-24, Ghaziabad", programmes: ["B.Tech", "MBA"], groups: ["Engineering", "Management"], website: "https://www.imsec.ac.in", verify: true },
  { slug: "manav-rachna-faridabad", name: "Manav Rachna International Institute of Research and Studies", shortName: "Manav Rachna", type: "NCR Private", city: "Faridabad", location: "Sector 43, Aravalli Hills, Faridabad", programmes: ["B.Tech", "BBA", "BCA", "B.Pharm", "B.Com", "BA LL.B", "MBA"], groups: ["Engineering", "Management", "Computer Applications", "Pharmacy", "Law"], website: "https://manavrachna.edu.in", verify: true },
  { slug: "lingayas-vidyapeeth", name: "Lingaya's Vidyapeeth", shortName: "Lingaya's", type: "NCR Private", city: "Faridabad", location: "Nachauli, Jasana Road, Faridabad", programmes: ["B.Tech", "BBA", "BCA", "B.Pharm", "MBA"], groups: ["Engineering", "Management", "Computer Applications", "Pharmacy"], website: "https://www.lingayasvidyapeeth.edu.in", verify: true },
  { slug: "jims-greater-noida", name: "JIMS Engineering Management Technical Campus", shortName: "JIMS Greater Noida", type: "NCR Private", city: "Greater Noida", location: "48/4 Knowledge Park III, Greater Noida", programmes: ["B.Tech", "BBA", "MBA"], groups: ["Engineering", "Management"], website: "https://www.jimsgn.org", verify: true },
];

function legacyToRaw(s: LegacySeed): RawCollege {
  const progs: Programme[] = [];
  for (const name of s.programmes) {
    const parts = /ll\.?b/i.test(name) && name.includes("/") ? name.split("/").map((x) => x.trim()) : [name];
    for (const n of parts) progs.push({ name: n, ...deptOfLegacy(n) });
  }
  const ipu = s.type === "IPU Affiliated";
  return {
    slug: s.slug,
    name: s.name,
    shortName: s.shortName,
    category: ipu ? "ipu" : "ncr-private",
    ownership: "Private",
    city: s.city,
    address: `${s.location}, ${s.city}`,
    affiliation: ipu ? "Affiliated to Guru Gobind Singh Indraprastha University (GGSIPU)" : s.accreditation ?? "",
    approvals: [],
    website: s.website,
    programmes: progs,
    approxFee: null,
    about:
      s.description ??
      (ipu
        ? `${s.name} (${s.shortName}) is a private institution located in ${s.location}, ${s.city}. ${IPU_NOTE}`
        : `${s.name} is a private institution located in ${s.location}, ${s.city}, in the Delhi-NCR region. Admission is through the institution's own process; entrance requirements vary by programme.`),
    highlights: [],
    contact: {},
    sources: s.website ? [s.website] : [],
    verified: false,
  };
}

function build(): College[] {
  const json = [...RAW_IPU, ...RAW_DEEMED, ...RAW_NCR].filter(
    (x): x is RawCollege => !!x && typeof (x as RawCollege).slug === "string" && !!(x as RawCollege).name,
  );
  const seen = new Set<string>();
  const out: College[] = [];
  for (const r of json) {
    if (seen.has(r.slug)) continue;
    seen.add(r.slug);
    out.push(normalise(r));
  }
  for (const s of seeds) if (!seen.has(s.slug)) out.push(normalise(legacyToRaw(s)));
  return out;
}

export const COLLEGES: College[] = build();

export const COLLEGE_TYPES: CollegeType[] = ["IPU Affiliated", "NCR Private", "Deemed University"];
export const COLLEGE_CITIES: string[] = Array.from(new Set(COLLEGES.map((c) => c.city))).sort();
export const COLLEGE_STATES: string[] = Array.from(new Set(COLLEGES.map((c) => c.state).filter(Boolean))).sort();
export const PROGRAMME_GROUPS: ProgrammeGroup[] = ["Engineering", "Management", "Law", "Computer Applications", "Media & Journalism", "Education", "Pharmacy", "Sciences & Humanities"];

export function getCollege(slug: string) {
  return COLLEGES.find((c) => c.slug === slug);
}

export function collegesByDept(dept: Department) {
  return COLLEGES.filter((c) => c.departments.includes(dept));
}

export function baseName(n: string) {
  return n.replace(/\s*\(.*$/, "").trim() || n;
}

/** Short list of programme names for cards (distinct base names, e.g. "B.Tech", "MBA"). */
export function topProgrammes(c: College, n = 4): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of c.programmeList) {
    const base = baseName(p.name);
    if (!seen.has(base)) {
      seen.add(base);
      out.push(base);
    }
  }
  return out.slice(0, n);
}

/** Lightweight card data sent to the client explorer (keeps the page payload small). */
export type CollegeListItem = {
  slug: string;
  name: string;
  shortName: string;
  category: CollegeCategory;
  ownership: Ownership;
  city: string;
  state: string;
  affiliation: string;
  feeText: string | null;
  feeMin: number | null;
  verified: boolean;
  programmes: [string, Department, Level][];
  top: string[];
  extra: number;
};
export function toListItem(c: College): CollegeListItem {
  const top = topProgrammes(c, 5);
  const bases = new Set(c.programmeList.map((p) => baseName(p.name)));
  return {
    slug: c.slug,
    name: c.name,
    shortName: c.shortName,
    category: c.category,
    ownership: c.ownership,
    city: c.city,
    state: c.state,
    affiliation: c.affiliation,
    feeText: c.approxFee?.text ?? null,
    feeMin: c.feeMin ?? null,
    verified: c.verified,
    programmes: c.programmeList.map((p) => [p.name, p.dept, p.level]),
    top,
    extra: Math.max(0, bases.size - top.length),
  };
}
