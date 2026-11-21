import type { SiteKey } from "@/sites/types";

export type Step = { icon: string; title: string; text: string; cta?: { label: string; href: string } };

/** Step-by-step admission process, per site. */
export function getProcessSteps(key: SiteKey): Step[] {
  if (key === "guidance") {
    return [
      { icon: "book", title: "Choose your course", text: "Explore courses and colleges. Shortlist programmes that match your interests, marks and budget.", cta: { label: "Browse colleges", href: "/colleges" } },
      { icon: "chat", title: "Counselling or enquiry", text: "Talk to a counsellor to compare options and understand eligibility, entrance requirements and deadlines.", cta: { label: "Enquire now", href: "/contact" } },
      { icon: "userplus", title: "Register on the portal", text: "Create your account with a unique email and mobile number and fill in your application.", cta: { label: "Register now", href: "/registration" } },
      { icon: "filecheck", title: "Keep documents ready", text: "Upload marksheets or equivalent proof, ID, photo and signature. Requirements differ if you are appearing in or have passed Class 12.", cta: { label: "Documents checklist", href: "/admission/instructions" } },
      { icon: "wallet", title: "Pay the fee", text: "Pay any registration or counselling fee online. Check the amount on the payment page before paying.", cta: { label: "Fee structure", href: "/admission/fee-structure" } },
      { icon: "award", title: "Seat and confirmation", text: "Take part in the official university or college counselling. Seat allotment and confirmation are decided by the institution." },
    ];
  }
  const test = key === "jee" ? "JEE Scholarship test" : "CUET Scholarship test";
  return [
    { icon: "book", title: "Check eligibility and choose programme", text: `Confirm you meet the eligibility conditions and pick the programme you are aiming for.`, cta: { label: "Scholarships", href: "/scholarships" } },
    { icon: "chat", title: "Counselling or enquiry", text: "Have questions? Speak to our team about the test, documents and participating institutes.", cta: { label: "Enquire now", href: "/contact" } },
    { icon: "userplus", title: "Register on the portal", text: `Create your account and start the ${test} application.`, cta: { label: "Register now", href: "/registration" } },
    { icon: "filecheck", title: "Documents and photo", text: "Upload your photograph and signature, and keep ID and marksheets ready.", cta: { label: "Documents checklist", href: "/admission/instructions" } },
    { icon: "wallet", title: "Pay the fee", text: "Pay the application fee online and note your application number.", cta: { label: "Fee structure", href: "/admission/fee-structure" } },
    { icon: "award", title: "Admit card, test and confirmation", text: "Download the admit card, take the online test and check results. Dates and slabs are To be announced.", cta: { label: "Examination portal", href: "/portal" } },
  ];
}

export type DocGroup = { title: string; note?: string; items: string[] };

/** Documents that everyone needs. */
export const ALWAYS_DOCS: string[] = [
  "Photo identity proof (Aadhaar card or other government ID)",
  "Recent passport-size photograph",
  "Scanned signature on white paper",
  "Class 10 marksheet or certificate (for date of birth proof)",
  "Category certificate (SC / ST / OBC / EWS / PwD), only if you claim a category benefit",
];

export const PASSED_DOCS: string[] = [
  "Class 12 marksheet and passing certificate",
  "Entrance exam scorecard and admit card, where applicable",
  "Transfer / migration certificate, if asked by the college",
  "Domicile or residence proof, where the process requires it",
];

export const APPEARING_DOCS: string[] = [
  "Class 12 marksheet is not available yet: keep the Class 11 marksheet",
  "Admit card of the Class 12 board exam or a school bonafide certificate (provisional proof)",
  "Entrance exam admit card, where applicable",
  "Upload the Class 12 marksheet as soon as the result is declared; admission is confirmed only after you pass",
];

export const INSTRUCTIONS: string[] = [
  "Use a unique email address and mobile number that you can access at any time.",
  "Fill in your name, date of birth and parent names exactly as on your Class 10 marksheet.",
  "Scan documents clearly in colour; make sure every page is readable.",
  "Check the file type and size limits on the upload screen before uploading.",
  "Review every field before final submission; details cannot normally be edited later.",
  "Note your application number and keep a copy of the form and fee receipt.",
  "Never share your password or OTP with anyone. We will never ask for it.",
  "Rely on official notices for dates and fees; unofficial social media posts can be wrong.",
];
