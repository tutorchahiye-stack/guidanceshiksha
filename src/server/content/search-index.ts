import type { SiteKey } from "@/server/db/enums";
import { cached } from "./cache";
import { globalTag, siteTag } from "./tags";
import { getScopedColleges } from "./catalog-queries";
import { getCoursesScoped } from "./catalog";
import { getExams } from "./directory";
import { getPosts } from "./site-content";
import { getNotices } from "./notices";

export type SearchType = "college" | "course" | "exam" | "notice" | "blog" | "page";
export type SearchItem = { t: SearchType; title: string; sub: string; url: string; kw: string };

const PAGES: [string, string, string, string][] = [
  ["Admission Process", "/admission/process", "Steps to apply", "how to apply counselling"],
  ["Fee Structure", "/admission/fee-structure", "Fees and charges", "fees cost"],
  ["Admission Instructions", "/admission/instructions", "Before you apply", "documents eligibility"],
  ["FAQ", "/faq", "Frequently asked questions", "questions help doubts"],
  ["Contact Us", "/contact", "Call, WhatsApp or visit", "phone address email office"],
  ["Registration", "/registration", "Register for counselling", "enquiry apply sign up"],
  ["Scholarships", "/scholarships", "Scholarship test and benefits", "scholarship"],
  ["Downloads", "/downloads", "Brochures and forms", "download pdf brochure"],
  ["About Us", "/about", "Who we are", "about"],
];
const PORTAL: [string, string, string][] = [
  ["Scholarship Test", "/portal/scholarship", "Register for the scholarship test"],
  ["Syllabus", "/portal/syllabus", "Test syllabus and pattern"],
  ["Mock Test", "/portal/mock-test", "Practice test"],
  ["Admit Card", "/portal/admit-card", "Download your admit card"],
  ["Result", "/portal/result", "Check your result"],
  ["Participating Institutes", "/participating-institutes", "Colleges taking part"],
  ["Eligibility", "/eligibility", "Who can apply"],
  ["Benefits", "/benefits", "Scholarship benefits"],
];

async function build(key: SiteKey): Promise<SearchItem[]> {
  const safe = async <T>(p: Promise<T>, fb: T): Promise<T> => { try { return await p; } catch { return fb; } };
  const [colleges, courses, exams, posts, notices] = await Promise.all([
    safe(getScopedColleges(key), []), safe(getCoursesScoped(key), []), safe(getExams(), []), safe(getPosts(key), []), safe(getNotices(key, 40), []),
  ]);
  const out: SearchItem[] = [];
  for (const c of colleges) out.push({ t: "college", title: c.name, sub: [c.city, c.category].filter(Boolean).join(" | "), url: `/colleges/${c.slug}`, kw: [c.shortName, c.affiliation, ...c.programmeNames.slice(0, 6)].filter(Boolean).join(" ") });
  const seen = new Set<string>();
  for (const c of courses) {
    if (!c.slug || seen.has(c.slug)) continue;
    seen.add(c.slug);
    out.push({ t: "course", title: c.name, sub: [c.shortName, c.level, c.duration].filter(Boolean).join(" | "), url: `/courses/${c.slug}`, kw: [c.shortName, c.code, c.stream, c.department].filter(Boolean).join(" ") });
  }
  for (const e of exams) out.push({ t: "exam", title: e.name, sub: e.full, url: `/exams/${e.slug}`, kw: [e.full, e.group, e.body].filter(Boolean).join(" ") });
  for (const n of notices) out.push({ t: "notice", title: n.title, sub: n.source, url: n.url, kw: "" });
  for (const p of posts) out.push({ t: "blog", title: p.title, sub: p.category, url: `/${p.type}/${p.slug}`, kw: p.excerpt.slice(0, 120) });
  const pages = PAGES.map(([title, url, sub, kw]) => ({ t: "page" as const, title, sub, url, kw }));
  if (key !== "guidance") for (const [title, url, sub] of PORTAL) pages.push({ t: "page", title, sub, url, kw: "portal scholarship" });
  return [...out, ...pages];
}

/** Compact per-site search index (cached; revalidated by the colleges / courses / exams / posts / notices tags). */
export const getSearchIndex = (key: SiteKey): Promise<SearchItem[]> =>
  cached(["search-index", key], () => build(key), { tags: [globalTag("colleges"), globalTag("courses"), globalTag("exams"), siteTag(key, "posts"), siteTag(key, "notices")] }).catch(() => build(key));
