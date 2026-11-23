import type { SiteKey } from "@/sites/types";

// FAQ content for all sites. Anything not officially published is "To be announced" / "Check official notice".
export type FaqCategory = "Admission" | "Registration" | "Documents" | "Fees & Refund" | "Scholarship" | "Colleges & IPU";
export type FaqItem = { q: string; a: string; cat: FaqCategory; sites?: SiteKey[] };

export const FAQ_CATEGORIES: FaqCategory[] = ["Admission", "Registration", "Documents", "Fees & Refund", "Scholarship", "Colleges & IPU"];

const ALL: FaqItem[] = [
  // ---- Admission
  { cat: "Admission", sites: ["guidance"], q: "How does admission guidance work?", a: "You share your interests, marks and budget; a counsellor suggests suitable courses and colleges, explains the official counselling process and helps you with registration, documents and deadlines. Final admission is always decided by the university or college." },
  { cat: "Admission", sites: ["guidance"], q: "Do you guarantee admission or a seat?", a: "No. We are an advisory service. Seats are allotted by the university or college as per merit, category and the official counselling rules. Please read our Disclaimer." },
  { cat: "Admission", sites: ["guidance"], q: "Which courses can I get guidance for?", a: "B.Tech / B.E., BBA, MBA, BCA, MCA, law, journalism and media, education and other programmes at IPU-affiliated and Delhi-NCR private colleges. See the Courses and Colleges pages." },
  { cat: "Admission", sites: ["jee", "cuet"], q: "What is the admission process after the test?", a: "Registered candidates take the online test, results and scholarship details are announced on this website, and qualified candidates receive guidance on shortlisting participating institutes. Dates and the exact process are To be announced." },
  { cat: "Admission", q: "When do admissions start?", a: "Dates differ for every university and programme. Please check the official notice; we publish updates on the Notices page as soon as they are available." },
  { cat: "Admission", q: "Can I apply if I am still appearing in Class 12?", a: "In most cases you can register while appearing, but admission is confirmed only after you meet the eligibility (pass marks) in the final result. Check the official notice for the programme you want." },
  // ---- Registration
  { cat: "Registration", q: "How do I register?", a: "Click Register Now, create an account with your email address and mobile number, then complete the steps shown on the portal: personal details, academic details, address, course choice and document upload." },
  { cat: "Registration", q: "Can two candidates use the same email address or mobile number?", a: "No. Each candidate needs a unique email address and mobile number because they are used for login and communication." },
  { cat: "Registration", q: "Can I edit my details after submitting?", a: "Details usually cannot be changed after final submission, so review every field before you submit. For genuine corrections, contact us with your application number." },
  { cat: "Registration", q: "I forgot my password. What should I do?", a: "Use the Forgot account option on the sign-in screen of the registration portal. If you still cannot sign in, contact us with your registered email." },
  // ---- Documents
  { cat: "Documents", q: "Which documents should I keep ready?", a: "Class 10 and Class 12 marksheets (or the documents listed for appearing students), a photo ID such as Aadhaar, a recent passport-size photograph, a scanned signature, and a category certificate if you claim a category benefit. See the Admission Instructions page for a full checklist." },
  { cat: "Documents", q: "I am appearing in Class 12 and do not have the marksheet yet. What do I upload?", a: "Keep your Class 11 marksheet, admit card or a school bonafide certificate ready, and submit the Class 12 marksheet as soon as it is issued. Exact requirements are listed in the official notice." },
  { cat: "Documents", q: "What size and format should photo and signature be?", a: "Use a clear, recent passport-size photograph and a scanned signature in JPG or PNG. The exact size limits are shown on the upload screen of the registration portal." },
  { cat: "Documents", q: "Do I need a category or EWS certificate?", a: "Only if you want to claim a category or EWS benefit where the process allows it. Keep a valid, recently issued certificate in the prescribed format." },
  // ---- Fees & Refund
  { cat: "Fees & Refund", sites: ["guidance"], q: "Is there a fee for registration or counselling?", a: "Registration and counselling fee details are To be announced. Any amount is shown on the registration or payment page before you pay." },
  { cat: "Fees & Refund", sites: ["jee"], q: "What is the application fee?", a: "There is a registration fee, paid online. The amount is shown in the instructions and on the payment page before you pay." },
  { cat: "Fees & Refund", sites: ["cuet"], q: "What is the application fee?", a: "The fee amount is To be announced by the organisers. It is shown on the payment page before you pay." },
  { cat: "Fees & Refund", q: "Which payment modes are accepted?", a: "Net banking, debit/credit cards and UPI through the online payment gateway." },
  { cat: "Fees & Refund", q: "My payment failed or money was debited without confirmation. What now?", a: "Do not pay again immediately. Note the transaction reference and contact us with your application number and payment proof so that we can verify the status." },
  { cat: "Fees & Refund", q: "Is the fee refundable?", a: "Refunds, if any, are governed by the Refund Policy. In general fees are non-refundable once processing has started. Please read the policy before paying." },
  { cat: "Fees & Refund", sites: ["guidance"], q: "What will the college fees be?", a: "College fees differ by college, course and category and can change every year. The Colleges page shows approximate fees with their source where available; always confirm the final fee in writing with the college." },
  // ---- Scholarship
  { cat: "Scholarship", sites: ["jee"], q: "What is the JEE Scholarship?", a: "It is a private, merit-based Admission cum Scholarship Test for B.Tech / B.E. aspirants: a 3-hour, 90-question online test on the JEE Main syllabus. It is not JEE Main or JEE Advanced and is not conducted by the NTA." },
  { cat: "Scholarship", sites: ["cuet"], q: "What is the CUET Scholarship?", a: "It is a private, merit-based Admission cum Scholarship Test for undergraduate aspirants: a 3-hour, 90-question online test in three sections. It is not the CUET (UG) conducted by the NTA." },
  { cat: "Scholarship", sites: ["jee", "cuet"], q: "Who can take the Scholarship-Only option?", a: "Students who have already taken admission can still appear to be considered for a scholarship." },
  { cat: "Scholarship", sites: ["jee", "cuet"], q: "What are the scholarship slabs and test dates?", a: "Scholarship slabs, dates and the marking scheme are To be announced. They will be published on this website and shared with registered candidates." },
  { cat: "Scholarship", sites: ["jee", "cuet"], q: "Is a scholarship guaranteed?", a: "No. Scholarships are merit based, decided by participating institutions and are not guaranteed by participation." },
  { cat: "Scholarship", sites: ["guidance"], q: "Do you offer scholarship tests?", a: "Our group runs two private tests: the JEE Scholarship (B.Tech) at jeescholarship.com and the CUET Scholarship (UG) at cuetscholarship.com. See the Scholarships page for details." },
  // ---- Colleges & IPU
  { cat: "Colleges & IPU", q: "What is GGSIPU (IPU)?", a: "Guru Gobind Singh Indraprastha University is a state university in Delhi with many affiliated colleges offering undergraduate and postgraduate programmes. Admission rules and schedules are published on ipu.ac.in." },
  { cat: "Colleges & IPU", q: "Does IPU accept CUET scores?", a: "GGSIPU issued a notification on 24 January 2026 regarding acceptance of CUET scores for B.Tech admission. Rules can change, so please read the official notification on ipu.ac.in." },
  { cat: "Colleges & IPU", q: "Are all the colleges you list affiliated to IPU?", a: "No. The Colleges page separates IPU-affiliated colleges from Delhi-NCR private colleges and universities. Always verify affiliation and approvals on the official websites." },
  { cat: "Colleges & IPU", q: "Where can I see official IPU notices?", a: "The Notices page has an IPU Notices tab fed from the official admission notices page. Always confirm details on ipu.ac.in." },
];

/** All FAQs for a site, categorised. Items without `sites` apply to every site. */
export function getFaqs(siteKey: SiteKey): FaqItem[] {
  return ALL.filter((f) => !f.sites || f.sites.includes(siteKey));
}

export function getFaqCategories(siteKey: SiteKey): FaqCategory[] {
  const present = new Set(getFaqs(siteKey).map((f) => f.cat));
  return FAQ_CATEGORIES.filter((c) => present.has(c));
}

/** A short selection (plain q/a) for the home page. */
export function getHomeFaqs(siteKey: SiteKey, limit = 6): { q: string; a: string }[] {
  return getFaqs(siteKey).slice(0, limit).map(({ q, a }) => ({ q, a }));
}
