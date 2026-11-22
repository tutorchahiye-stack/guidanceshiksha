/** SEO checklist + score for a post (pure). Returns checks (pass/warn/fail) and a 0-100 score. */
import { blocksText, kindOf, stripInline, wordCount, type Block } from "./blocks";

export type SeoInput = {
  title: string; slug: string; focusKeyword: string; seoTitle: string; seoDescription: string; excerpt: string; ogImage: string; featuredAlt: string; featuredImage: string; body: Block[];
};
export type Check = { key: string; label: string; state: "pass" | "warn" | "fail"; tip: string; weight: number };

export const TITLE_MAX = 60;
export const DESC_MIN = 120;
export const DESC_MAX = 160;

const has = (hay: string, kw: string) => !!kw && hay.toLowerCase().includes(kw.toLowerCase());

export function seoChecks(p: SeoInput): Check[] {
  const kw = p.focusKeyword.trim();
  const h1 = p.title;
  const metaTitle = p.seoTitle || p.title;
  const desc = p.seoDescription || p.excerpt;
  const firstPara = stripInline((p.body.find((b) => kindOf(b) === "p")?.p ?? [""])[0] ?? "");
  const text = blocksText(p.body);
  const words = wordCount(p.body);
  const links = p.body.flatMap((b) => [...(b.p ?? []), ...(b.list ?? []), ...(b.faq ?? []).map((f) => f.a)]).join(" ").match(/\]\((https?:\/\/[^)]+|\/[^)]*)\)/g) ?? [];
  const internal = links.filter((l) => /\]\(\//.test(l) || /guidanceshiksha|jeescholarship|cuetscholarship/i.test(l)).length;
  const images = p.body.filter((b) => b.img?.src);
  const missingAlt = images.filter((b) => !b.img?.alt.trim()).length + (p.featuredImage && !p.featuredAlt.trim() ? 1 : 0);
  const sentences = text.split(/[.!?]+\s/).filter(Boolean);
  const avgSentence = sentences.length ? words / sentences.length : 0;
  const longParas = p.body.filter((b) => kindOf(b) === "p" && (b.p ?? []).some((x) => x.split(/\s+/).length > 120)).length;
  const headings = p.body.filter((b) => kindOf(b) === "h2" || kindOf(b) === "h3").length;
  const c = (key: string, label: string, state: Check["state"], tip: string, weight = 1): Check => ({ key, label, state, tip, weight });
  return [
    c("kw", "Focus keyword set", kw ? "pass" : "fail", "Choose the phrase people would search for.", 2),
    c("kw-title", "Keyword in the title (H1)", !kw ? "warn" : has(h1, kw) ? "pass" : "fail", "Use the focus keyword in the post title.", 2),
    c("kw-meta", "Keyword in the meta title", !kw ? "warn" : has(metaTitle, kw) ? "pass" : "fail", "Add the keyword to the SEO title, near the start.", 1),
    c("kw-first", "Keyword in the first paragraph", !kw ? "warn" : has(firstPara, kw) ? "pass" : "fail", "Mention the keyword in the opening paragraph.", 2),
    c("kw-desc", "Keyword in the meta description", !kw ? "warn" : has(desc, kw) ? "pass" : "fail", "Write the keyword into the meta description.", 1),
    c("kw-slug", "Keyword in the URL", !kw ? "warn" : has(p.slug.replace(/-/g, " "), kw) ? "pass" : "warn", "Short URLs containing the keyword rank better.", 1),
    c("kw-head", "Keyword in a subheading", !kw ? "warn" : p.body.some((b) => b.h && has(b.h, kw)) ? "pass" : "warn", "Use the keyword in at least one H2/H3.", 1),
    c("title-len", `Meta title up to ${TITLE_MAX} characters`, !metaTitle ? "fail" : metaTitle.length <= TITLE_MAX && metaTitle.length >= 20 ? "pass" : "warn", `Now ${metaTitle.length} characters.`, 2),
    c("desc-len", `Meta description ${DESC_MIN}-${DESC_MAX} characters`, !desc ? "fail" : desc.length >= DESC_MIN && desc.length <= DESC_MAX ? "pass" : "warn", `Now ${desc.length} characters.`, 2),
    c("words", "At least 300 words", words >= 600 ? "pass" : words >= 300 ? "pass" : words >= 150 ? "warn" : "fail", `Now ${words} words.`, 2),
    c("headings", "Has subheadings (H2/H3)", headings >= 2 ? "pass" : headings === 1 ? "warn" : "fail", "Break the post into sections.", 1),
    c("read-sent", "Readable sentences (avg. under 22 words)", avgSentence === 0 ? "warn" : avgSentence <= 22 ? "pass" : "warn", `Average ${avgSentence.toFixed(1)} words per sentence.`, 1),
    c("read-para", "No very long paragraphs", longParas ? "warn" : "pass", "Split paragraphs over 120 words.", 1),
    c("links", "At least 1 internal link", internal >= 1 ? "pass" : "warn", `${internal} internal link(s). Link to related colleges, courses or exams.`, 1),
    c("alt", "Images have alt text", images.length === 0 && !p.featuredImage ? "warn" : missingAlt === 0 ? "pass" : "fail", missingAlt ? `${missingAlt} image(s) missing alt text.` : "Add at least one image.", 1),
    c("og", "Social share image set", p.ogImage || p.featuredImage ? "pass" : "warn", "Set an OG image or featured image.", 1),
  ];
}

export function seoScore(checks: Check[]): number {
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const got = checks.reduce((s, c) => s + c.weight * (c.state === "pass" ? 1 : c.state === "warn" ? 0.5 : 0), 0);
  return Math.round((got / total) * 100);
}
