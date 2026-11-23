// Content for the JEE Scholarship and CUET Scholarship test sites.
// Anything not published by the organisers is shown as "To be announced" - do not invent figures.

export type ScholarshipKey = "jee" | "cuet";
export const TBA = "To be announced";

export type ExamInfo = {
  key: ScholarshipKey;
  testName: string;
  programmeLabel: string; // B.Tech / UG
  programmes: string;
  sibling: { name: string; domain: string; blurb: string };
  duration: string;
  questions: string;
  pattern: string[];
  sections: { name: string; topics: string[] }[];
  fee: string;
  eligibility: string[];
  documents: string[];
  benefits: { title: string; text: string }[];
  dates: { label: string; value: string }[];
  slabs: { band: string; benefit: string }[];
};

const COMMON_DOCS = [
  "Aadhaar card or school identity card",
  "Latest marksheet (Class 12, or Class 11 if appearing in 2026)",
  "Recent passport-size photograph",
  "Scanned signature",
  "Proof of admission (only if you are already enrolled and choose the Scholarship-Only option)",
  "Income certificate (only for EWS applicants)",
];

const COMMON_BENEFITS = [
  { title: "Merit-based scholarship", text: "Scholarship benefits are awarded on test performance. The slab structure will be published by the organisers; nothing is guaranteed in advance." },
  { title: "Admission guidance", text: "Qualified candidates receive help in shortlisting participating institutes and understanding their admission process." },
  { title: "Scholarship-Only option", text: "Students who have already taken admission can still appear for the test to be considered for a scholarship." },
  { title: "Open to all categories", text: "Selection is purely merit based. There is no category-wise reservation in the scholarship test." },
  { title: "Online, simple application", text: "Registration, document upload and fee payment are completed online in seven simple steps." },
];

export const EXAMS: Record<ScholarshipKey, ExamInfo> = {
  jee: {
    key: "jee",
    testName: "Joint Entrance Exam Admission cum Scholarship Test 2026",
    programmeLabel: "B.Tech",
    programmes: "B.Tech / B.E. programmes",
    sibling: { name: "CUET Scholarship", domain: "cuetscholarship.com", blurb: "the undergraduate (UG) scholarship test" },
    duration: "3 hours",
    questions: "90 multiple-choice questions",
    pattern: ["Mode: online / as communicated in the admit card", "Total questions: 90 MCQs", "Duration: 3 hours", "Syllabus follows the JEE Main syllabus (Physics, Chemistry, Mathematics)", "Marking scheme: " + TBA],
    sections: [
      { name: "Physics", topics: ["Units and measurements", "Kinematics and laws of motion", "Work, energy and power", "Rotational motion and gravitation", "Thermodynamics and kinetic theory", "Electrostatics and current electricity", "Magnetism and electromagnetic induction", "Optics and modern physics"] },
      { name: "Chemistry", topics: ["Some basic concepts and atomic structure", "Chemical bonding and thermodynamics", "Equilibrium and electrochemistry", "Chemical kinetics and surface chemistry", "Periodic table and p, d, f block elements", "Coordination compounds", "Organic chemistry: basics, hydrocarbons, functional groups", "Biomolecules and polymers"] },
      { name: "Mathematics", topics: ["Sets, relations and functions", "Algebra: complex numbers, quadratic equations, matrices, determinants", "Permutations, combinations and binomial theorem", "Sequences and series", "Coordinate geometry", "Calculus: limits, differentiation, integration", "Vectors and 3D geometry", "Probability and statistics"] },
    ],
    fee: "Registration fee, payable online",
    eligibility: [
      "Indian citizen.",
      "Passed Class 12, or appearing in Class 12 in 2026.",
      "Aspiring for B.Tech / B.E. admission.",
      "Students already enrolled in a B.Tech programme may apply under the Scholarship-Only option.",
      "No strict upper age limit.",
      "Selection is purely merit based; there is no category-wise reservation.",
    ],
    documents: COMMON_DOCS,
    benefits: COMMON_BENEFITS,
    dates: [{ label: "Registration opens", value: TBA }, { label: "Last date to apply", value: TBA }, { label: "Admit card", value: TBA }, { label: "Test date", value: TBA }, { label: "Result", value: TBA }],
    slabs: [{ band: "Scholarship slabs", benefit: TBA }],
  },
  cuet: {
    key: "cuet",
    testName: "Common University Admission cum Scholarship Test 2026",
    programmeLabel: "UG",
    programmes: "undergraduate programmes such as BBA, BA, B.Com, BCA and B.Sc",
    sibling: { name: "JEE Scholarship", domain: "jeescholarship.com", blurb: "the B.Tech scholarship test" },
    duration: "3 hours",
    questions: "90 multiple-choice questions",
    pattern: ["Mode: online / as communicated in the admit card", "Total questions: 90 MCQs", "Duration: 3 hours", "Three sections, described below", "Marking scheme: " + TBA],
    sections: [
      { name: "Verbal Ability & Reading Comprehension", topics: ["Reading comprehension passages", "Vocabulary, synonyms and antonyms", "Sentence correction and para-jumbles", "Grammar usage"] },
      { name: "Quantitative Aptitude & Logical Reasoning", topics: ["Number system and arithmetic", "Percentages, ratio, profit and loss", "Time, speed and work", "Algebra and geometry basics", "Series, coding-decoding and syllogisms"] },
      { name: "Data Interpretation & Logical Reasoning", topics: ["Tables, bar graphs and pie charts", "Data sufficiency", "Arrangements and puzzles", "Blood relations and directions"] },
    ],
    fee: TBA,
    eligibility: [
      "Indian citizen.",
      "Passed Class 12, or appearing in Class 12 in 2026.",
      "Aspiring for undergraduate (UG) admission.",
      "Students already enrolled in a UG programme may apply under the Scholarship-Only option.",
      "No strict upper age limit.",
      "Selection is purely merit based; there is no category-wise reservation.",
    ],
    documents: COMMON_DOCS,
    benefits: COMMON_BENEFITS,
    dates: [{ label: "Registration opens", value: TBA }, { label: "Last date to apply", value: TBA }, { label: "Admit card", value: TBA }, { label: "Test date", value: TBA }, { label: "Result", value: TBA }],
    slabs: [{ band: "Scholarship slabs", benefit: TBA }],
  },
};

export const APPLICATION_STEPS = [
  { title: "Registration", text: "Create your account with a unique email address and mobile number." },
  { title: "Personal details", text: "Enter your name, date of birth, parent details and category information." },
  { title: "Examination details", text: "Provide your Class 10 and Class 12 board, year and marks details." },
  { title: "Address", text: "Add your permanent and correspondence address." },
  { title: "Apply for course", text: "Choose the programme you are aspiring for." },
  { title: "Upload photo and signature", text: "Upload a recent passport-size photograph and your scanned signature." },
  { title: "Pay fee online and submit", text: "Pay through net banking, card or UPI, submit the form, note your application number and print the form and fee receipt." },
];

export type Faq = { q: string; a: string };

export function getFaqs(key: ScholarshipKey): Faq[] {
  const e = EXAMS[key];
  return [
    { q: "How do I apply?", a: "Click Registration, create your account and complete the seven application steps: personal details, examination details, address, course, photo and signature upload, and online fee payment. Keep your application number and print the form and receipt." },
    { q: "Can more than one candidate use the same email address or mobile number?", a: "No. Each candidate must register with a unique email address and mobile number, because they are used for login and communication." },
    { q: "Who is eligible?", a: `An Indian citizen who has passed Class 12 or is appearing in 2026 and is aspiring for ${e.programmeLabel} admission. Students already enrolled may use the Scholarship-Only option. See the Eligibility page for details.` },
    { q: "What information do I need before starting?", a: "Your Class 10 and Class 12 details, a valid email address and mobile number, your address, and the documents listed on the Eligibility page." },
    { q: "Which documents and images do I need to upload?", a: "A recent passport-size photograph and a scanned signature are required in the application. Keep Aadhaar or school ID and your latest marksheet ready for verification." },
    { q: "What is the application fee?", a: key === "jee" ? "There is a registration fee, payable online. The amount is shown in the instructions and on the payment page before you pay." : "The fee amount will be announced by the organisers. It is shown on the payment page before you pay." },
    { q: "Which payment modes are accepted?", a: "Net banking, debit/credit cards and UPI through the online payment gateway." },
    { q: "My payment failed. What should I do?", a: "Wait a few minutes, check your bank statement and then retry. If the amount was not debited, you can safely pay again." },
    { q: "Can I change my details after submitting the form?", a: "Details cannot normally be edited after final submission, so review every field carefully before submitting. For genuine corrections, write to us with your application number." },
    { q: "Money was debited but I did not get a confirmation. What now?", a: "Do not pay again immediately. Note the transaction reference and email or call us with your application number and payment proof; we will help verify the payment status." },
    { q: "Are scholarship amounts and test dates announced?", a: "Scholarship slabs, dates and the marking scheme are To be announced. They will be published on this website and communicated to registered candidates." },
  ];
}
