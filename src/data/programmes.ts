import type { SiteKey } from "@/sites/types";

/** An "institution" option in step 3 of the application and the programmes offered under it. */
export type Institution = { name: string; programmes: string[] };

export type PortalProgrammeConfig = {
  /** Label of the first select in the "Course Preference" step. */
  institutionLabel: string;
  institutions: Institution[];
  /** Prefix for generated application / enrolment numbers. */
  idPrefix: string;
};

/** Academic session shown on the application form and receipt. */
export const ADMISSION_YEAR = 2027;

/* The registration fee is NOT defined here: it comes from the database (site_settings.registration_fee_paise, edited in the admin panel). */

const BTECH_BRANCHES = [
  "B.Tech (Computer Science & Engineering)",
  "B.Tech (Information Technology)",
  "B.Tech (Artificial Intelligence & Machine Learning)",
  "B.Tech (Data Science)",
  "B.Tech (Electronics & Communication Engineering)",
  "B.Tech (Electrical Engineering)",
  "B.Tech (Mechanical Engineering)",
  "B.Tech (Civil Engineering)",
  "B.Tech (Chemical Engineering)",
  "B.Tech (Biotechnology)",
  "B.Tech (Aerospace Engineering)",
  "B.Tech (Automobile Engineering)",
];

export const PROGRAMMES: Record<SiteKey, PortalProgrammeConfig> = {
  guidance: {
    institutionLabel: "Institution",
    idPrefix: "GDN",
    institutions: [
      {
        name: "GGSIPU (IP University) – Affiliated Colleges",
        programmes: [
          "B.Tech (Computer Science & Engineering)", "B.Tech (Information Technology)", "B.Tech (Electronics & Communication Engineering)",
          "B.Tech (Mechanical Engineering)", "B.Tech (Civil Engineering)", "BCA", "BBA", "BBA (Banking & Insurance)", "MBA", "BA LLB", "BBA LLB", "LLB",
          "B.Pharm", "B.Ed", "BJMC", "B.Com (Hons.)",
        ],
      },
      {
        name: "Delhi-NCR Private Universities",
        programmes: [
          "B.Tech (Computer Science & Engineering)", "B.Tech (Artificial Intelligence & Machine Learning)", "B.Tech (Electronics & Communication Engineering)",
          "BCA", "BBA", "MBA", "BA LLB", "BBA LLB", "LLB", "B.Pharm", "BJMC", "B.Sc (Hons.)", "B.Des",
        ],
      },
      {
        name: "Delhi-NCR Private Colleges",
        programmes: ["B.Tech (Computer Science & Engineering)", "BCA", "BBA", "MBA", "LLB", "B.Pharm", "B.Ed", "BJMC", "B.Com (Hons.)"],
      },
    ],
  },
  jee: {
    institutionLabel: "Institution Type",
    idPrefix: "JEE",
    institutions: [
      { name: "IITs / NITs / IIITs / GFTIs (JEE Main & Advanced counselling)", programmes: BTECH_BRANCHES },
      { name: "State Engineering Universities & Colleges", programmes: BTECH_BRANCHES },
      { name: "Private Engineering Universities & Colleges", programmes: BTECH_BRANCHES },
    ],
  },
  cuet: {
    institutionLabel: "University Type",
    idPrefix: "CUET",
    institutions: [
      {
        name: "Central Universities (CUET-UG)",
        programmes: ["BBA", "BA (Hons.)", "BA (Programme)", "B.Com (Hons.)", "B.Com (Programme)", "BCA", "B.Sc (Hons.)", "B.Sc (Programme)"],
      },
      {
        name: "State & Deemed Universities accepting CUET",
        programmes: ["BBA", "BA (Hons.)", "B.Com (Hons.)", "BCA", "B.Sc (Hons.)"],
      },
      {
        name: "Private Universities accepting CUET",
        programmes: ["BBA", "BA (Hons.)", "B.Com (Hons.)", "BCA", "B.Sc (Hons.)"],
      },
    ],
  },
};

/** Course duration in years. Same structure as the original: ordered regex rules, first match wins, default 2. */
const DURATION_RULES: [RegExp, number][] = [
  [/^(BA|BBA|B\.Com) LLB/, 5],
  [/^(B\.Tech|B\.Pharm)/, 4],
  [/^(BCA|BBA|BA|B\.Com|B\.Sc|B\.Des|BJMC|LLB|Polytechnic)/, 3],
];
export const durationYears = (programme: string): number => DURATION_RULES.find(([re]) => re.test(programme))?.[1] ?? 2;
