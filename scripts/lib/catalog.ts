/** Programme-name helpers shared by the import scripts and the seed (department / level / duration inference, dedupe keys). */
export type Level = "UG" | "PG" | "Diploma" | "PhD";
export type DeptTitle =
  | "Engineering & Technology" | "Medical & Allied Sciences" | "Management" | "Law" | "Computer Applications & IT" | "Education"
  | "Journalism & Media" | "Design & Architecture" | "Hospitality & Tourism" | "Commerce & Arts" | "Other";

/** Normalised key: "B.Tech. (CSE)" and "B.Tech (CSE)" collide on purpose. */
export const courseKey = (s: string): string => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");

/** Level from the programme name (conventions: B./BA/BBA... = UG, M./MBA/MCA/LLM... = PG). Never guessed when unclear: returns null. */
export function inferLevel(name: string): Level | null {
  const n = name.trim();
  if (/ph\.?\s*d|doctor of philosophy|\bd\.?\s*sc\b/i.test(n)) return "PhD";
  if (/^(pg|post[\s-]?graduate|post m\.?sc|advance(d)? diploma|pgd)/i.test(n) || /\bpgd(m|e)?\b/i.test(n) || /post graduate diploma/i.test(n)) return /diploma/i.test(n) && /^diploma/i.test(n) ? "Diploma" : "PG";
  if (/^(diploma|d\.?\s*pharm|certificate)/i.test(n)) return "Diploma";
  if (/^(m\.?\s?d\.?|m\.?\s?s\.?|m\.?\s?ch|d\.?\s?m\.?)\s*[(.\s]/i.test(n) || /^m[ds]\s*\(/i.test(n)) return "PG";
  if (/^(mba|mca|mms|mpt|mpo|mph|mot|ll\.?m|m\.?\s?(tech|sc|a|com|ed|pharm|arch|plan|design|phil|e|s)\b|master|mvsc|mba)/i.test(n)) return "PG";
  if (/^(b\.?\s?tech|b\.?\s?e\b|b\.?\s?sc|b\.?\s?a\b|ba\b|bba|bca|bms|bhmct|bpt|bpo|bot|bams|bhms|mbbs|bds|b\.?\s?com|b\.?\s?ed|b\.?\s?el|ll\.?b|integrated|bachelor|b\.?\s?pharm|b\.?\s?arch|b\.?\s?design|b\.?\s?optom|b\.?\s?voc|bjmc|baslp|bmlt|bmlt|bfa|bsw|bpes|b\.?\s?s\b|le-|lateral)/i.test(n) || /^b\.?\s?\w/i.test(n)) return "UG";
  return null;
}

const RULES: [RegExp, DeptTitle][] = [
  [/b\.?\s?arch|m\.?\s?arch|m\.?\s?plan|b\.?\s?design|m\.?\s?design|architect|interior|vastu/i, "Design & Architecture"],
  [/packaging/i, "Engineering & Technology"],
  [/\bll\.?\s?[bm]\b|law|legal|\bllb\b|\bllm\b/i, "Law"],
  [/\bb\.?\s?ed\b|\bm\.?\s?ed\b|b\.?\s?el\.?\s?ed|itep|education|teacher|\bd\.?\s?el\.?\s?ed\b/i, "Education"],
  [/bhmct|hotel|hospitality|tourism|catering|culinary/i, "Hospitality & Tourism"],
  [/\bbca\b|\bmca\b|computer application|\bm\.?sc\.?\s*\(?\s*(it|computer)/i, "Computer Applications & IT"],
  [/journalism|mass comm|\bjmc\b|\bba\s*\(\s*mc\s*\)|\bma\s*\(\s*mc\s*\)|media|\bmc\s*&\s*dd\b/i, "Journalism & Media"],
  [/\bmba\b|\bbba\b|\bpgdm\b|\bbms\b|\bmms\b|management|\bpgdfls?a\b|business|executive/i, "Management"],
  [/b\.?\s?tech|m\.?\s?tech|\bb\.?\s?e\b|\bm\.?\s?e\b|engineering|\bfpt\b|polytechnic/i, "Engineering & Technology"],
  [/mbbs|\bbds\b|\bm\.?\s?[ds]\b|\bm\.?\s?d\.?\s*\(|\bm\.?\s?s\.?\s*\(|\bm\.?\s?ch\b|\bd\.?\s?m\.?\s*\(|nursing|physio|\bbpt\b|\bmpt\b|\bbpo\b|\bbot\b|\bmot\b|baslp|mlt|\bmit\b|pharm|ayurved|\bbams\b|homoeo|homeo|\bbhms\b|unani|dental|medical|paramedic|optometr|public health|\bmph\b|epidemiolog|psychiatr|rehabilitation|clinical|health|radio|yoga|diabetes|child guidance|\bmpo\b/i, "Medical & Allied Sciences"],
  [/b\.?\s?com|m\.?\s?com|\bb\.?\s?a\b|\bm\.?\s?a\b|\bba\s*\(|\bma\s*\(|liberal arts|economics|english|humanities|commerce/i, "Commerce & Arts"],
];

export function inferDept(name: string): DeptTitle {
  for (const [re, d] of RULES) if (re.test(name)) return d;
  return "Other";
}

/** "4 yrs" -> { text: "4 years", months: 48 }; "5 ½ yrs" -> 66 months. Null when it cannot be read. */
export function parseDuration(raw: string | null | undefined): { text: string; months: number } | null {
  if (!raw) return null;
  const m = /^(\d+(?:\.\d+)?)\s*(½|1\/2|½)?\s*(yrs?|years?|months?)/i.exec(raw.trim());
  if (!m) return null;
  const isMonths = /^m/i.test(m[3]);
  const n = Number(m[1]) + (m[2] ? 0.5 : 0);
  const months = Math.round(isMonths ? n : n * 12);
  const text = isMonths ? `${n} month${n === 1 ? "" : "s"}` : `${n} year${n === 1 ? "" : "s"}`;
  return { text, months };
}

/** Streams (broad, for filters). Only inferred from unambiguous name patterns. */
export function inferStream(name: string): string | null {
  if (/b\.?\s?com|m\.?\s?com|\bbba\b|\bmba\b|\bbms\b/i.test(name)) return "Commerce & Management";
  if (/b\.?\s?tech|m\.?\s?tech|b\.?\s?arch|b\.?\s?sc|m\.?\s?sc|\bbca\b|\bmca\b|pharm|mbbs|nursing|physio/i.test(name)) return "Science";
  if (/\bb\.?\s?a\b|\bm\.?\s?a\b|\bba\s*\(|\bma\s*\(|liberal arts|journalism/i.test(name)) return "Arts & Humanities";
  return null;
}
