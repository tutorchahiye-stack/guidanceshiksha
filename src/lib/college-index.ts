// Client-safe types + helpers for the colleges directory (list rows, filters, derived exam hints). No server imports.
import type { CollegeCategory } from "@/data/colleges";

/** One compact college record as sent to the browser (all filters run client-side on these). */
export type CIRow = {
  s: string; // slug
  n: string; // name
  sn: string; // short name
  cat: CollegeCategory;
  own: string;
  city: string;
  st: string; // state
  reg: "delhi" | "ncr" | "other";
  area?: string;
  pin?: string;
  addr: string;
  aff: string; // affiliation (as stored)
  affG: string; // affiliation group (facet)
  est?: string;
  fee: string | null;
  fmin: number | null;
  fmax: number | null;
  /** Accepted exam slugs. */
  ex: string[];
  /** true = exams are the usual route for this kind of college (not a stored fact): shown with "verify". */
  exD: boolean;
  /** Programmes: [name, department, level]. */
  p: [string, string, string][];
  top: string[];
  more: number;
  web?: string;
  ver: boolean;
};

export type ExamOpt = { slug: string; name: string; full: string; elig: string; group: string };

export const CATEGORY_NAMES: Record<CollegeCategory, string> = { ipu: "IPU affiliated", "ncr-private": "Delhi-NCR private", deemed: "Deemed university" };
export const CATEGORY_SHORT_NAMES: Record<CollegeCategory, string> = { ipu: "IPU", "ncr-private": "NCR Private", deemed: "Deemed" };
export const GROUP_OF: Record<string, CollegeCategory> = { ipu: "ipu", ncr: "ncr-private", "ncr-private": "ncr-private", deemed: "deemed", govt: "ipu" };
export const KEY_OF: Record<CollegeCategory, string> = { ipu: "ipu", "ncr-private": "ncr", deemed: "deemed" };

export const FEE_BUCKETS: { key: string; label: string; test: (m: number | null) => boolean }[] = [
  { key: "u1", label: "Up to ₹1 lakh / year", test: (m) => m != null && m < 1e5 },
  { key: "1-3", label: "₹1 – 3 lakh / year", test: (m) => m != null && m >= 1e5 && m < 3e5 },
  { key: "3-6", label: "₹3 – 6 lakh / year", test: (m) => m != null && m >= 3e5 && m < 6e5 },
  { key: "6p", label: "Above ₹6 lakh / year", test: (m) => m != null && m >= 6e5 },
  { key: "na", label: "Fee not listed", test: (m) => m == null },
];

/** Group long free-text affiliation lines into a short facet label. */
export function affGroup(aff: string): string {
  const a = aff.toLowerCase();
  if (!a.trim() || /not stated/.test(a)) return "Not stated";
  if (/indraprastha|ggsipu|\bipu\b/.test(a)) return "GGSIPU (IPU)";
  if (/kalam|aktu/.test(a)) return "AKTU";
  if (/maharshi dayanand|\bmdu\b/.test(a)) return "MDU Rohtak";
  if (/deemed/.test(a)) return "Deemed university";
  if (/state private/.test(a)) return "State private university";
  if (/central university/.test(a)) return "Central university";
  if (/state university/.test(a)) return "State university";
  return aff.length > 36 ? `${aff.slice(0, 34).trim()}…` : aff;
}

/** Human line for the fee column. */
export const feeLabel = (r: Pick<CIRow, "fee">) => r.fee ?? "Fee on request";

const norm = (s: string) => s.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();

/**
 * Entrance exams that are the usual route for this kind of college + programmes. This is guidance only (there is no official
 * college-to-exam source), so the UI labels it "usually" / "verify on the official site" and stored college_exams rows win over it.
 */
export function deriveExams(cat: CollegeCategory, progs: { name: string; dept: string; level: string }[]): string[] {
  const out = new Set<string>();
  for (const p of progs) {
    const n = norm(p.name);
    const ug = p.level === "UG";
    const pg = p.level === "PG";
    if (/mbbs|bds|nursing|ayush|bams|bhms|b ?pt\b|physiotherapy/.test(n)) out.add("neet-ug");
    if (/arch/.test(n) && ug) out.add("nata");
    if (/^b ?des|design/.test(n) && ug) out.add("uceed");
    if (/hotel|hospitality|culinary/.test(n) && ug) out.add("nchm-jee");
    if (/ll ?b|ba ?ll|bba ?ll|law/.test(n)) { out.add(cat === "ipu" ? "ipu-cet" : "clat"); continue; }
    if (p.dept === "Engineering & Technology" && ug) { out.add("jee-main"); continue; }
    if (/mba|pgdm/.test(n)) { out.add("cat"); out.add("mat-cmat"); continue; }
    if (cat === "ipu") { if (ug || pg) out.add("ipu-cet"); continue; }
    if (ug) out.add("cuet-ug");
    else if (pg) out.add("cuet-pg");
  }
  return [...out];
}

/** Branch abbreviations so "CSE" finds "Computer Science & Engineering". */
const BRANCH: Record<string, string[]> = {
  cse: ["computer science"], cs: ["computer science"], it: ["information technology"], ece: ["electronics and communication", "electronics & communication", "electronics communication"],
  eee: ["electrical and electronics", "electrical & electronics"], ee: ["electrical"], me: ["mechanical"], ce: ["civil"], ai: ["artificial intelligence"], aiml: ["artificial intelligence"],
  ds: ["data science"], aids: ["data science"], bt: ["biotechnology"],
};
export function branchMatches(branch: string, text: string): boolean {
  const b = norm(branch).replace(/[^a-z0-9 &]/g, "");
  const t = norm(text).replace(/&/g, "and");
  if (!b) return true;
  if (t.includes(b.replace(/&/g, "and"))) return true;
  if (new RegExp(`\\b${b.replace(/[^a-z0-9]/g, "")}\\b`).test(t.replace(/[^a-z0-9 ]/g, ""))) return true;
  return (BRANCH[b.replace(/[^a-z]/g, "")] ?? []).some((x) => t.includes(x.replace(/&/g, "and")));
}

/** Base programme name without the parenthetical branch: "B.Tech (CSE)" -> "B.Tech". */
export const baseOf = (n: string) => n.replace(/\s*\(.*$/, "").trim() || n;
