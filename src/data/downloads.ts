import type { SiteKey } from "@/sites/types";

export type FileType = "pdf" | "doc" | "xls" | "zip";
export type DownloadItem = {
  id: string;
  title: string;
  desc: string;
  type: FileType;
  category: "Brochure" | "Guide" | "Fee" | "Form" | "Exam";
  sites: SiteKey[];
  /** Real file URL once available. Missing => "Coming soon" card with href "#". */
  href?: string;
  size?: string;
};

export const DOWNLOADS: DownloadItem[] = [
  { id: "prospectus", title: "Prospectus / Brochure", desc: "Overview of programmes, colleges and the counselling process.", type: "pdf", category: "Brochure", sites: ["guidance", "jee", "cuet"] },
  { id: "admission-guide", title: "Admission Guide", desc: "Step-by-step guide from course choice to seat confirmation.", type: "pdf", category: "Guide", sites: ["guidance", "jee", "cuet"] },
  { id: "fee-sheet", title: "Fee Sheet", desc: "Registration and counselling fee details, once announced.", type: "pdf", category: "Fee", sites: ["guidance", "jee", "cuet"] },
  { id: "documents-checklist", title: "Documents Checklist", desc: "Printable checklist for students appearing in or passed Class 12.", type: "pdf", category: "Guide", sites: ["guidance", "jee", "cuet"] },
  { id: "college-list", title: "College List (IPU and Delhi-NCR)", desc: "Shortlisting worksheet for IPU-affiliated and NCR colleges.", type: "xls", category: "Brochure", sites: ["guidance"] },
  { id: "information-bulletin", title: "Test Information Bulletin", desc: "Eligibility, pattern, syllabus and instructions for the scholarship test.", type: "pdf", category: "Exam", sites: ["jee", "cuet"] },
  { id: "sample-paper", title: "Sample Paper", desc: "Sample questions in the test format.", type: "pdf", category: "Exam", sites: ["jee", "cuet"] },
  { id: "scholarship-guide", title: "Scholarship Guide", desc: "How the scholarship works and what to check before applying.", type: "pdf", category: "Guide", sites: ["guidance", "jee", "cuet"] },
];

export function getDownloads(siteKey: SiteKey): DownloadItem[] {
  return DOWNLOADS.filter((d) => d.sites.includes(siteKey));
}
