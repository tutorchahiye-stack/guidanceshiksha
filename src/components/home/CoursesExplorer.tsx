import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { shortCourse } from "@/lib/short-course";
import "@/styles/home.css";

export type CourseCard = { name: string; slug?: string | null; level?: string; duration?: string };
export type DeptData = { slug: string; title: string; icon: string; courses: CourseCard[] };

export { shortCourse };

const POPULAR: RegExp[] = [/^B\.Tech CSE$/i, /^B\.Tech AI ?& ?ML/i, /^B\.Tech AI ?& ?DS/i, /^B\.Tech ECE/i, /^B\.Tech IT$/i, /^B\.Tech (ME|Mechanical)/i, /^B\.Tech (CE|Civil)/i, /^B\.Tech EEE/i, /^BBA$/i, /^BCA$/i, /^MBA$/i, /^B\.Com( \(Hons\))?$/i, /^BA LLB|^BA LL\.B/i, /^B\.Pharm/i, /^B\.Sc/i, /^BJMC|JMC/i, /^B\.Des/i, /^B\.Ed/i, /^M\.Tech/i, /^MCA/i, /^PGDM/i];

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
  const limit = siteKey === "guidance" ? 40 : 60;
  // round-robin across departments so the first items are a good mix (guidance), straight order otherwise
  const pick = siteKey === "guidance"
    ? Array.from({ length: max }, (_, i) => order.map((c) => c[i]).filter(Boolean)).flat()
    : order.flat();
  const all: Item[] = [];
  const noisy = (n: string) => /2nd shift|second shift|^LE[- ]|\(CS\) \(CS\)/i.test(n) || (siteKey !== "guidance" && /^(M\.|M\s|MBA|MCA|PG)/i.test(shortCourse(n)));
  for (const c of pick) {
    if (noisy(c.name)) continue;
    const label = shortCourse(c.name);
    const key = label.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seen.has(key)) continue;
    seen.add(key);
    all.push({ label, href: hrefOf(c) });
  }
  // most searched courses first (B.Tech CSE / AI & ML / AI & DS / ECE ..., MBA, BBA, BCA ...), the rest keeps catalogue order
  const rank = (l: string) => { const i = POPULAR.findIndex((re) => re.test(l)); return i < 0 ? POPULAR.length : i; };
  const sorted = siteKey === "guidance" || siteKey === "cuet" ? [...all].sort((x, y) => rank(x.label) - rank(y.label)) : all;
  flat.push(...sorted.slice(0, limit));
  return (
    <div className="hm-cl2">
      <ul className="hm-pl">
        {flat.map((c, i) => <li key={c.label} className={i >= 8 ? "x" : undefined}><Link href={c.href}>{c.label}</Link></li>)}
      </ul>
      {siteKey === "guidance" && depts.length > 1 && (
        <p className="hm-dp"><b>By department:</b>{depts.map((d) => <Link key={d.slug} href={`/courses#${d.slug}`}>{d.title}</Link>)}</p>
      )}
      <p className="hm-vall"><Link className="btn navy" href="/courses">View all courses <Icon n="arrow" /></Link></p>
    </div>
  );
}
