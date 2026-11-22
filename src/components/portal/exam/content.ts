import { TBA, type ExamInfo } from "@/data/exams";

/** UI-only content for the exam-portal pages (/portal/<slug>). No invented dates or numbers: unknowns are "To be announced". */
export type Block =
  | { t: "cards"; title?: string; items: { icon?: string; title: string; text: string; tag?: string }[] }
  | { t: "timeline"; title?: string; items: { label: string; value: string }[] }
  | { t: "lists"; items: { title: string; points: string[] }[] }
  | { t: "table"; title?: string; head: string[]; rows: string[][] }
  | { t: "downloads"; title?: string; items: { title: string; meta: string }[] }
  | { t: "steps"; title?: string; items: { title: string; text: string }[] }
  | { t: "note"; text: string }
  | { t: "custom"; id: "scorecard" | "helpdesk" };

export type PortalPageDef = { title: string; desc: string; blocks: (e: ExamInfo) => Block[]; cta?: { label: string; href: string }[] };

export const PORTAL_PAGES: Record<string, PortalPageDef> = {
  dates: {
    title: "Important Dates & Schedule",
    desc: "Key dates for registration, admit card, test and result.",
    blocks: (e) => [
      { t: "timeline", items: e.dates },
      { t: "note", text: "Dates are To be announced. They will be published here and sent to registered candidates." },
    ],
    cta: [{ label: "Register Now", href: "/registration" }, { label: "Admit card", href: "/portal/admit-card" }],
  },
  instructions: {
    title: "Exam Instructions",
    desc: "What to do before, during and after the test.",
    blocks: () => [
      { t: "lists", items: [
        { title: "Before the exam", points: ["Download and print your admit card.", "Keep a valid photo ID ready.", "Take the mock test to get used to the interface.", "Check the test date, time and mode on your admit card.", "Arrange a stable internet connection and a working device if the test is online."] },
        { title: "During the exam", points: ["Log in or report at the time shown on your admit card.", "Read each question fully before answering.", "Use the question palette to move between questions and mark for review.", "Do not refresh, close or switch the test window.", "Unfair means lead to cancellation of the candidature."] },
        { title: "After the exam", points: ["Submit the test before leaving.", "Watch this portal for the answer key and result.", "Keep your application number and roll number safe.", "Follow the counselling steps once the result is out."] },
      ] },
      { t: "note", text: "Marking scheme and any further rules are To be announced by the organisers." },
    ],
    cta: [{ label: "Try mock test", href: "/portal/mock-test" }, { label: "Admit card", href: "/portal/admit-card" }],
  },
  "sample-papers": {
    title: "Sample & Previous Papers",
    desc: "Practice papers to prepare for the test.",
    blocks: (e) => [
      { t: "downloads", items: [
        { title: `Sample paper 1 (${e.programmeLabel})`, meta: "PDF | To be announced" },
        { title: `Sample paper 2 (${e.programmeLabel})`, meta: "PDF | To be announced" },
        { title: "Previous year paper", meta: "PDF | To be announced" },
        { title: "Syllabus & pattern sheet", meta: "PDF | To be announced" },
      ] },
      { t: "note", text: "Downloads unlock after you register. Files are placeholders until published." },
    ],
    cta: [{ label: "Register to unlock", href: "/registration" }, { label: "Mock test", href: "/portal/mock-test" }],
  },
  centres: {
    title: "Exam Centre & Mode",
    desc: "How and where the test is conducted.",
    blocks: () => [
      { t: "cards", items: [
        { icon: "pin", title: "Centre allotment", text: "Your centre or login details appear on your admit card.", tag: TBA },
        { icon: "cog", title: "Test mode", text: "Mode is as communicated in the admit card.", tag: TBA },
        { icon: "cal", title: "Reporting time", text: "Report or log in before the time on your admit card.", tag: TBA },
        { icon: "check", title: "What to carry", text: "Printed admit card and a valid photo ID." },
      ] },
      { t: "lists", items: [{ title: "Technical requirements (online mode)", points: ["Laptop or desktop with a current browser.", "Stable internet connection.", "Webcam and microphone if proctoring is announced.", "Quiet, well-lit room."] }] },
    ],
    cta: [{ label: "Admit card", href: "/portal/admit-card" }, { label: "Helpdesk", href: "/portal/helpdesk" }],
  },
  "answer-key": {
    title: "Answer Key",
    desc: "Provisional answer key and objection process.",
    blocks: (e) => [
      { t: "table", head: ["Section", "Answer key", "Status"], rows: e.sections.map((s) => [s.name, "Download", TBA]) },
      { t: "steps", title: "Raising an objection", items: [
        { title: "Check the key", text: "Compare the provisional key with your responses." },
        { title: "Submit your objection", text: "Use the helpdesk within the window announced with the key." },
        { title: "Final key", text: "The final key is used for the result." },
      ] },
    ],
    cta: [{ label: "Raise a query", href: "/portal/helpdesk" }, { label: "Result", href: "/portal/result" }],
  },
  scorecard: {
    title: "Result & Scholarship Score Card",
    desc: "View and print your score card.",
    blocks: () => [{ t: "custom", id: "scorecard" }],
    cta: [{ label: "Scholarship slabs", href: "/portal/scholarship" }, { label: "Counselling", href: "/portal/counselling" }],
  },
  "merit-list": {
    title: "Rank & Merit List",
    desc: "Rank list of qualified candidates.",
    blocks: () => [
      { t: "table", head: ["Rank", "Roll number", "Candidate", "Scholarship band"], rows: [["--", "--", "--", TBA], ["--", "--", "--", TBA], ["--", "--", "--", TBA]] },
      { t: "note", text: "The merit list is To be announced after the result. Placeholder rows only." },
    ],
    cta: [{ label: "Check result", href: "/portal/result" }],
  },
  counselling: {
    title: "Counselling & Admission",
    desc: "Steps after the result: counselling, institute choice and admission.",
    blocks: () => [
      { t: "steps", items: [
        { title: "Check your result", text: "Note your score and scholarship band." },
        { title: "Register for counselling", text: "Counselling window and mode: To be announced." },
        { title: "Choose institutes", text: "Shortlist participating institutes and programmes." },
        { title: "Verify documents", text: "Keep originals and copies ready." },
        { title: "Confirm admission", text: "Pay fees to the institute through official channels." },
      ] },
      { t: "note", text: "Admission is decided by each institute. Scholarships are not guaranteed." },
    ],
    cta: [{ label: "Participating institutes", href: "/participating-institutes" }, { label: "Talk to a counsellor", href: "/contact" }],
  },
  helpdesk: {
    title: "Grievance & Helpdesk",
    desc: "Raise a query or grievance about the test.",
    blocks: () => [{ t: "custom", id: "helpdesk" }],
    cta: [{ label: "Contact us", href: "/contact" }, { label: "FAQs", href: "/faq" }],
  },
};
