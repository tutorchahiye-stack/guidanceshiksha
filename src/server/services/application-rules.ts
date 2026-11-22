/**
 * Validation rules of the 4-step candidate application (mirrors the portal UI, enforced server side).
 * step_data keeps the flat field names of the UI: state, city, cityOther, pincode, addr, s10st, b10, s10, sa10, ey10, r10, y10, m10, t10, p10,
 * (same for 12 + st12), cat, inst, course, docsOk.
 */
import { z } from "zod";
import { BOARDS, CATEGORIES, DOCS, DOC_TYPE, GENDERS, GEO, STREAMS, makeYears } from "../../components/portal/constants";
import { docsFor } from "../../components/portal/utils";
import { PROGRAMMES } from "../../data/programmes";
import type { SiteKey } from "../db/enums";
import { badRequest } from "../api/errors";

export { DOC_TYPE };
export const DOC_KEY: Record<string, string> = Object.fromEntries(Object.entries(DOC_TYPE).map(([k, v]) => [v, k]));
export const DOC_TYPES = Object.values(DOC_TYPE);

const text = (max: number) => z.string().trim().max(max).default("");
const req = (label: string, max: number) => z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} is too long`);

const issue = (ctx: z.RefinementCtx, path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });

// ---- step 1: address ------------------------------------------------------------------------------
export const step1Schema = z.object({
  state: z.string().refine((s) => s in GEO, "Select a valid state / UT"),
  city: req("City", 60),
  cityOther: text(60),
  pincode: z.string().regex(/^[0-9]{6}$/, "Pincode must be exactly 6 digits"),
  addr: req("Full address", 300).refine((s) => s.length >= 5, "Enter your full address"),
}).superRefine((d, ctx) => {
  const list = GEO[d.state] ?? [];
  const listed = d.city !== "Other" && list.includes(d.city);
  const typed = d.cityOther.trim() !== "" && d.city === d.cityOther.trim();
  if (!listed && !typed) issue(ctx, "city", "Select a city from the list for the chosen state (or choose Other and type your city)");
}).transform((d) => ({ ...d, cityOther: d.cityOther.trim() && !(GEO[d.state] ?? []).includes(d.city) ? d.cityOther.trim() : "" }));

// ---- step 2: academic -----------------------------------------------------------------------------
const classStatus = z.enum(["Passed", "Appearing"], { error: "Select Passed or Appearing" });
const num = /^\d+(\.\d{1,2})?$/;

export const step2Schema = z.object({
  s10st: classStatus, s12st: classStatus,
  b10: req("Class 10 board", 100), s10: req("Class 10 school", 120), sa10: req("Class 10 school address", 250),
  b12: req("Class 12 board", 100), s12: req("Class 12 school", 120), sa12: req("Class 12 school address", 250),
  st12: z.string().refine((s) => STREAMS.includes(s), "Select your Class 12 stream"),
  cat: z.string().refine((s) => CATEGORIES.includes(s), "Select a valid category"),
  ey10: text(4), ey12: text(4),
  r10: text(30), y10: text(4), m10: text(8), t10: text(8), p10: text(8),
  r12: text(30), y12: text(4), m12: text(8), t12: text(8), p12: text(8),
}).superRefine((d, ctx) => {
  const rec = d as Record<string, string>;
  const years = makeYears();
  const thisYear = new Date().getFullYear();
  for (const x of [10, 12] as const) {
    if (rec[`s${x}st`] === "Appearing") {
      const ey = rec[`ey${x}`];
      if (ey && ![thisYear, thisYear + 1, thisYear + 2].map(String).includes(ey)) issue(ctx, `ey${x}`, `Class ${x}th: invalid expected passing year`);
      continue;
    }
    if (!rec[`r${x}`]) issue(ctx, `r${x}`, `Class ${x}th: roll number is required`);
    if (!years.includes(rec[`y${x}`])) issue(ctx, `y${x}`, `Class ${x}th: select a valid passing year`);
    const m = rec[`m${x}`], t = rec[`t${x}`];
    if (!num.test(m)) issue(ctx, `m${x}`, `Class ${x}th: enter valid marks obtained`);
    if (!num.test(t) || Number(t) < 1 || Number(t) > 10000) issue(ctx, `t${x}`, `Class ${x}th: enter valid total marks`);
    else if (num.test(m) && Number(m) > Number(t)) issue(ctx, `m${x}`, `Class ${x}th: marks obtained cannot be more than total marks.`);
  }
}).transform((d) => {
  const out = { ...d } as Record<string, string>;
  for (const x of [10, 12]) {
    if (out[`s${x}st`] === "Appearing") for (const k of ["r", "y", "m", "t", "p"]) out[k + x] = "";
    else { out[`ey${x}`] = ""; out[`p${x}`] = ((Number(out[`m${x}`]) / Number(out[`t${x}`])) * 100).toFixed(2); }
  }
  return out;
});

// ---- step 3: course (catalog based; the semantic check "is this course offered on this site" lives in saveStep) ---
/** `inst` = the department / institution group the course was picked from (kept for the printed form), `course` = the course name. */
export function step3Schema(siteKey: SiteKey) {
  void siteKey;
  return z.object({ inst: req("Department / institution", 160), course: req("Course", 160) });
}

/** Static fallback check (the old per-site institution -> programmes list). */
export function staticCourseOk(siteKey: SiteKey, inst: string, course: string): boolean {
  return !!PROGRAMMES[siteKey].institutions.find((i) => i.name === inst)?.programmes.includes(course);
}

// ---- step 5: personal details (father, mother, date of birth, gender) -> stored in the student's site profile ---
const today = () => new Date().toISOString().slice(0, 10);
export const step5Schema = z.object({
  father: z.string().trim().min(2, "Enter the father name").max(80),
  mother: z.string().trim().min(2, "Enter the mother name").max(80),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth").refine((d) => d >= "1960-01-01" && d <= today(), "Enter a valid date of birth"),
  gender: z.string().refine((g) => GENDERS.includes(g), "Select a gender"),
});

// ---- step 4: documents (checkbox state only; files go through /api/student/documents) ---------------
export const step4Schema = z.object({
  docsOk: z.record(z.string(), z.boolean()).default({}),
});

export function stepSchema(step: number, siteKey: SiteKey): z.ZodType<Record<string, unknown>> {
  switch (step) {
    case 1: return step1Schema as unknown as z.ZodType<Record<string, unknown>>;
    case 2: return step2Schema as unknown as z.ZodType<Record<string, unknown>>;
    case 3: return step3Schema(siteKey) as unknown as z.ZodType<Record<string, unknown>>;
    case 4: return step4Schema as unknown as z.ZodType<Record<string, unknown>>;
    case 5: return step5Schema as unknown as z.ZodType<Record<string, unknown>>;
    default: throw badRequest("Unknown step");
  }
}

/** Throws a 400 with the UI's message when required documents are missing or not ticked as checked. */
export function assertDocumentsComplete(stepData: Record<string, unknown>, uploadedKeys: string[]): void {
  const list = docsFor(stepData as never);
  const have = new Set(uploadedKeys);
  const ok = (stepData.docsOk ?? {}) as Record<string, boolean>;
  const need = list.filter((d) => (d.level === "r" || (d.level === "c" && stepData.cat !== "General")) && !have.has(d.key));
  if (need.length) throw badRequest("Please upload: " + need.map((x) => x.label).join(", "));
  const unchecked = list.filter((d) => have.has(d.key) && !ok[d.key]);
  if (unchecked.length) throw badRequest("Please preview and tick the check box for: " + unchecked.map((x) => x.label).join(", "));
}

/** Full-application validation used on submit (steps 1-3 from stored data + documents). */
export function validateWholeApplication(stepData: Record<string, unknown>, siteKey: SiteKey, uploadedKeys: string[]): void {
  for (const n of [1, 2, 3]) {
    const r = stepSchema(n, siteKey).safeParse(stepData);
    if (!r.success) throw badRequest(`Step ${n} is incomplete: ${r.error.issues[0]?.message ?? "invalid data"}`, r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  }
  assertDocumentsComplete(stepData, uploadedKeys);
}

export const KNOWN_DOC_KEYS = DOCS.map((d) => d.key);
export { BOARDS };
