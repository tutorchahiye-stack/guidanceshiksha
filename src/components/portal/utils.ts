import { DOCS, type DocDef, type DocLevel } from "./constants";
import type { Application } from "./types";

/** True when the candidate is still appearing in Class 10 / 12 (field s10st / s12st). */
export const isAppearing = (a: Application, x: 10 | 12): boolean => a[`s${x}st`] === "Appearing";
export const EXPECTED_YEAR_12 = String(new Date().getFullYear() + (new Date().getMonth() > 5 ? 1 : 0));

/** Effective document level: Class 10/12 marksheet is "not required now" while that class is appearing. */
export const docLevel = (def: DocDef, a: Application): DocLevel =>
  (def.key === "c10" && isAppearing(a, 10)) || (def.key === "c12" && isAppearing(a, 12)) ? "n" : def.level;
export const docsFor = (a: Application) => DOCS.map((d) => ({ ...d, level: docLevel(d, a) }));

export const now = (): string => new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** a***@domain.com */
export const maskEmail = (e: string): string => e.replace(/^(.).*(@.*)$/, (_m, a: string, b: string) => a + "***" + b);
/** 98******10 */
export const maskMobile = (m: string): string => m.replace(/^(\d{2}).*(\d{2})$/, "$1******$2");

export const randomDigits = (min: number, max: number): number => Math.floor(min + Math.random() * (max - min));
export const newPinValue = (): string => String(randomDigits(100000, 1000000));

/** 145000 -> "1,450" ; 145050 -> "1,450.50" */
export const formatRupees = (paise: number): string =>
  (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });

/** "Today", "2 days ago", "3 weeks ago", else the date. */
export function relativeTime(iso: string): string {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days >= 14 ? "s" : ""} ago`;
  return d.toLocaleDateString("en-IN", { dateStyle: "medium" });
}
