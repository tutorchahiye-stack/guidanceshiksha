import { headers } from "next/headers";
import { getLiveSiteFromRequest } from "@/lib/content";
import { isIndexableHost } from "@/lib/seo/hosts";
import { absoluteUrl } from "@/lib/seo/urls";
import { getAllColleges, getExams } from "@/server/content/directory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** /llms.txt: plain-markdown summary of the site for AI crawlers (see llmstxt.org). Facts only, from site config + content layer. */
export async function GET() {
  const h = await headers();
  const out = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400", Vary: "Host" };
  if (!isIndexableHost(h.get("x-forwarded-host") ?? h.get("host"))) return new Response("Not available", { status: 404, headers: { ...out, "X-Robots-Tag": "noindex" } });
  const s = await getLiveSiteFromRequest();
  const u = (p: string) => absoluteUrl(s, p);
  const [colleges, exams] = await Promise.all([getAllColleges().catch(() => []), getExams().catch(() => [])]);
  const L: string[] = [
    `# ${s.name}`,
    "",
    `> ${s.seo.description}`,
    "",
    `${s.name} is operated by ${s.legalEntity}. It is an advisory and information service and does not guarantee admission, seats or scholarships. Always verify dates and rules on the official university and exam websites.`,
    "",
    "## Key pages",
    `- [Home](${u("/")}): ${s.tagline}`,
    `- [Colleges](${u("/colleges")}): searchable directory of colleges with programmes, approximate fees and eligibility`,
    `- [Courses](${u("/courses")}): course categories and eligibility`,
    `- [Entrance exams](${u("/exams")}): exam eligibility, pattern and documents`,
    `- [Notices](${u("/notices")}): latest official and own admission notices`,
    `- [News and guides](${u("/news")}): admission and counselling articles`,
    `- [Scholarships](${u("/scholarships")})`,
    `- [FAQ](${u("/faq")})`,
    `- [Contact](${u("/contact")})`,
    "",
  ];
  if (exams.length) L.push("## Exams", ...exams.slice(0, 40).map((e) => `- [${e.name}](${u(`/exams/${e.slug}`)}): ${e.full}`), "");
  if (colleges.length) L.push("## Colleges", ...colleges.slice(0, 60).map((c) => `- [${c.name}](${u(`/colleges/${c.slug}`)}): ${c.city}${c.state && c.state !== c.city ? `, ${c.state}` : ""}`), "");
  L.push("## Contact", ...s.contact.emails.slice(0, 2).map((e) => `- Email: ${e}`), ...s.contact.phones.slice(0, 2).map((p) => `- Phone: ${p}`), "", `Sitemap: ${u("/sitemap.xml")}`, "");
  return new Response(L.join("\n"), { headers: out });
}
