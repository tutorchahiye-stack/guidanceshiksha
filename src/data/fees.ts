import type { SiteKey } from "@/sites/types";
import { EXAMS } from "@/data/exams";

export const FEE_TBA = "To be announced";
export const FEE_CHECK = "Check official notice";

export type FeeRow = { item: string; amount: string; note: string; href?: string };

/** Fee rows per site. No invented numbers: unpublished amounts are placeholders. */
export function getFeeRows(key: SiteKey): FeeRow[] {
  if (key === "guidance") {
    return [
      { item: "Registration fee (this portal)", amount: FEE_TBA, note: "Shown on the registration page before you pay." },
      { item: "Counselling fee", amount: FEE_TBA, note: "Confirm with a counsellor before you pay." },
      { item: "University counselling / application fee", amount: FEE_CHECK, note: "Charged by the university (for example GGSIPU) and published on its official website.", href: "/notices" },
      { item: "College tuition and other fees", amount: "Varies by college", note: "Differs by college, course and category. See the Colleges page for approximate fees with their source.", href: "/colleges" },
    ];
  }
  const e = EXAMS[key];
  return [
    { item: "Test application fee", amount: e.fee, note: "Paid online through the registration portal; confirm the amount on the payment page." },
    { item: "Counselling / admission guidance fee", amount: FEE_TBA, note: "Announced by the organisers, if applicable." },
    { item: "College tuition and other fees", amount: "Varies by college", note: "Decided by each participating institute. Ask the institute for the complete fee in writing.", href: "/colleges" },
  ];
}
