import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import "@/styles/home.css";

export type CourseCard = { name: string; slug?: string | null; level?: string; duration?: string };
export type DeptData = { slug: string; title: string; icon: string; courses: CourseCard[] };

/** "Bachelor of Technology in Computer Science and Engineering" -> "B.Tech CSE" style short labels (plain text, no cards). */
const SHORT: [RegExp, string][] = [
  [/^bachelor of technology\s*(\(b\.?tech\))?\s*(in|-|:)?\s*/i, "B.Tech "], [/^b\.?\s?tech\.?\s*(in|-|:)?\s*/i, "B.Tech "], [/^b\.?\s?e\.?\s*(in|-|:)\s*/i, "B.E. "],
  [/^bachelor of business administration/i, "BBA"], [/^bachelor of computer applications?/i, "BCA"], [/^bachelor of commerce/i, "B.Com"],
  [/^bachelor of arts/i, "BA"], [/^bachelor of science/i, "B.Sc"], [/^master of business administration/i, "MBA"], [/^master of computer applications?/i, "MCA"],
  [/^master of technology/i, "M.Tech"], [/^bachelor of laws?/i, "LLB"], [/^bachelor of pharmacy/i, "B.Pharm"], [/^bachelor of design/i, "B.Des"],
];
const ABBR: [RegExp, string][] = [
  [/computer science (and|&) engineering/i, "CSE"], [/information technology/i, "IT"], [/electronics (and|&) communication(s)?( engineering)?/i, "ECE"],
  [/electrical (and|&) electronics( engineering)?/i, "EEE"], [/electrical engineering/i, "EE"], [/mechanical( and automation)?( engineering)?/i, "ME"], [/civil engineering/i, "CE"],
  [/artificial intelligence (and|&) data science/i, "AI & DS"], [/artificial intelligence (and|&) machine learning/i, "AI & ML"], [/cyber ?security/i, "Cyber Security"],
  [/data science/i, "Data Science"], [/\s*engineering$/i, ""],
];
export function shortCourse(name: string): string {
  let n = name.trim();
  for (const [re, to] of SHORT) if (re.test(n)) { n = n.replace(re, to); break; }
  for (const [re, to] of ABBR) n = n.replace(re, to);
  return n.replace(/\s{2,}/g, " ").replace(/\s*\(\s*\)/g, "").trim() || name;
}

type Item = { label: string; href: string };
const hrefOf = (c: CourseCard) => (c.slug ? `/colleges/course/${c.slug}` : `/colleges?course=${encodeURIComponent(c.name)}`);

/**
 * Courses as one plain, wrapped list of links (no tabs, no cards, no enquire buttons): jee/cuet list every course of their scoped catalogue,
 * guidance the top ~12 plus department links. Mobile shows the first 4 items (CSS) then "View all courses".
 */
export function CoursesExplorer({ depts, siteKey }: { depts: DeptData[]; siteKey: string }) {
  const seen = new Set<string>();
  const flat: Item[] = [];
  const order = depts.map((d) => d.courses);
  const max = Math.max(...order.map((c) => c.length), 0);
  const limit = siteKey === "guidance" ? 12 : 60;
  // round-robin across departments so the first items are a good mix (guidance), straight order otherwise
  const pick = siteKey === "guidance"
    ? Array.from({ length: max }, (_, i) => order.map((c) => c[i]).filter(Boolean)).flat()
    : order.flat();
  for (const c of pick) {
    const label = shortCourse(c.name);
    if (seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    flat.push({ label, href: hrefOf(c) });
    if (flat.length >= limit) break;
  }
  return (
    <div className="hm-cl2">
      <ul className="hm-pl">
        {flat.map((c, i) => <li key={c.label} className={i >= 4 ? "x" : undefined}><Link href={c.href}>{c.label}</Link></li>)}
      </ul>
      {siteKey === "guidance" && depts.length > 1 && (
        <p className="hm-dp"><b>By department:</b>{depts.map((d) => <Link key={d.slug} href={`/courses#${d.slug}`}>{d.title}</Link>)}</p>
      )}
      <p className="hm-vall"><Link className="btn navy" href="/courses">View all courses <Icon n="arrow" /></Link></p>
    </div>
  );
}
