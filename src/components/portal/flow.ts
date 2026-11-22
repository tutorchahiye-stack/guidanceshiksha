import { val, type User } from "./types";

type Resumable = Pick<User, "app" | "father" | "mother" | "dob" | "gender">;

/**
 * Candidate flow after sign-up (account + basic details + OTP) and the instructions:
 *   course -> personal -> academic -> address -> documents -> preview -> payment.
 * `server` is the step number understood by PUT /api/student/application (1 address, 2 academic, 3 course, 4 documents, 5 personal).
 */
export type FlowKey = "course" | "personal" | "academic" | "address" | "documents";
export const FLOW: { key: FlowKey; server: number; title: string; short: string }[] = [
  { key: "course", server: 3, title: "Choose Your Course", short: "Course" },
  { key: "personal", server: 5, title: "Personal Details", short: "Personal" },
  { key: "academic", server: 2, title: "Academic Details", short: "Academic" },
  { key: "address", server: 1, title: "Address Details", short: "Address" },
  { key: "documents", server: 4, title: "Upload Documents", short: "Documents" },
];
/** 1-based position of a step in the flow (what the #/apply/N route uses). */
export const uiStep = (k: FlowKey): number => FLOW.findIndex((f) => f.key === k) + 1;

/** First step that still needs data (the "continue where you left" target). */
export function resumeStep(u: Resumable): number {
  const a = u.app;
  if (!val(a, "course")) return 1;
  if (!(u.father && u.mother && u.dob && u.gender)) return 2;
  if (!(val(a, "s10st") && val(a, "b10") && val(a, "s12st") && val(a, "b12"))) return 3;
  if (!(val(a, "state") && val(a, "pincode"))) return 4;
  return 5;
}
export const resumeRoute = (u: Resumable): string => (u.app.paid ? "dashboard" : "apply/" + resumeStep(u));

/** Normalised state name for matching the DB geo table with the portal's fixed state list. */
export const normState = (s: string): string => s.toLowerCase().replace(/&/g, "and").replace(/\(nct\)|\bnct\b/g, "").replace(/[^a-z]+/g, "");
