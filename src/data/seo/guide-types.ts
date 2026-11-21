import type { SiteKey } from "@/sites/types";
import type { Faq } from "./courses";

/** Same block shape as posts (`h`, `p`, `list`); paragraphs and list items may contain [text](/path) links. */
export type GuideBlock = { h?: string; p?: string[]; list?: string[] };
export type Guide = {
  slug: string;
  title: string;
  /** Short H1-style title used in cards. */
  short: string;
  description: string;
  category: "Admissions" | "Courses" | "Colleges" | "Fees & Scholarships";
  /** ISO date of last review. */
  reviewed: string;
  /** ISO date first published. */
  published: string;
  readMins: number;
  sites: SiteKey[];
  body: GuideBlock[];
  faqs: Faq[];
  /** Internal links shown under the article. */
  related: { label: string; href: string }[];
};
