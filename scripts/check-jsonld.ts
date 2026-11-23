/**
 * Sanity-check the JSON-LD builders: required fields present, no invented data, serialisation is script-safe.
 * Run: npx tsx --conditions=react-server scripts/check-jsonld.ts   (exit code 1 on failure)
 */
import { guidance } from "../src/sites/guidance";
import { jee } from "../src/sites/jee";
import { cuet } from "../src/sites/cuet";
import {
  articleLd, breadcrumbListLd, collegeLd, courseLd, faqLd, itemListLd, organizationLd, serializeLd, testEventLd, websiteLd, type LdNode,
} from "../src/lib/seo/jsonld";
import { absoluteUrl, canonicalPath, clampDescription } from "../src/lib/seo/urls";

let failed = 0;
const ok = (cond: unknown, msg: string) => {
  if (!cond) { failed++; console.error(`FAIL  ${msg}`); } else console.log(`ok    ${msg}`);
};
const need = (n: LdNode | null, fields: string[], label: string) => {
  ok(!!n, `${label} built`);
  if (!n) return;
  for (const f of fields) ok(n[f] !== undefined && n[f] !== null && n[f] !== "", `${label}.${f}`);
  ok(n["@context"] === "https://schema.org", `${label} @context`);
};

for (const site of [guidance, jee, cuet]) {
  const tag = `[${site.key}]`;
  const org = organizationLd(site);
  need(org, ["@id", "name", "url", "logo", "contactPoint", "address"], `${tag} Organization`);
  // sameAs is only emitted when social links exist (jee/cuet have none until set in admin settings).
  ok(site.contact.social.length === 0 || Array.isArray(org.sameAs), `${tag} sameAs present when socials exist`);
  ok(String(org.url).startsWith(`https://${site.domain}`), `${tag} org url on own domain`);
  ok(!JSON.stringify(org).includes("guidanceshiksha.com/"), `${tag} no old-domain page URL in org`);

  const web = websiteLd(site);
  need(web, ["@id", "url", "name", "potentialAction"], `${tag} WebSite`);
  ok(JSON.stringify(web).includes("{search_term_string}"), `${tag} SearchAction template`);

  const bc = breadcrumbListLd(site, [{ name: "Colleges", path: "/colleges" }]);
  const items = bc.itemListElement as { position: number; item: string }[];
  ok(items.length === 2 && items[0].position === 1 && items[1].item === `https://${site.domain}/colleges`, `${tag} BreadcrumbList positions + absolute urls`);
}

need(faqLd([{ q: "Q?", a: "A." }]), ["mainEntity"], "FAQPage");
ok(faqLd([]) === null, "FAQPage empty -> null");
need(articleLd(guidance, { path: "/news/x", title: "T", datePublished: "2026-01-01" }), ["headline", "datePublished", "dateModified", "author", "publisher", "image", "mainEntityOfPage"], "Article");
need(collegeLd(guidance, { slug: "abc", name: "ABC College", city: "Delhi", address: "Sector 1, Delhi", website: "https://abc.example" }), ["name", "url", "address", "sameAs"], "CollegeOrUniversity");
const bare = collegeLd(guidance, { slug: "abc", name: "ABC College" });
ok(!("telephone" in bare) && !("foundingDate" in bare) && !("sameAs" in bare), "College omits unknown fields (no invented data)");
need(itemListLd(guidance, "List", [{ name: "A", path: "/a" }], "CollegeOrUniversity"), ["itemListElement", "numberOfItems"], "ItemList");
ok(itemListLd(guidance, "List", []) === null, "ItemList empty -> null");
need(courseLd(guidance, { name: "B.Tech", description: "d" }), ["name", "description", "provider"], "Course");
ok(testEventLd(jee, { name: "n", description: "d", path: "/portal" }) === null, "Event without a date -> null (no fake dates)");
need(testEventLd(jee, { name: "n", description: "d", path: "/portal", startDate: "2027-01-10T10:00:00+05:30" }), ["startDate", "location", "eventStatus"], "Event (real date)");

const s = serializeLd({ a: "</script><script>alert(1)</script>" });
ok(!s.includes("</script>") && !s.includes("<"), "serializeLd escapes <");
ok(canonicalPath("/colleges/?dept=law#x") === "/colleges", "canonicalPath strips query/hash/trailing slash");
ok(absoluteUrl(jee, "/exams/jee-main?x=1") === "https://jeescholarship.com/exams/jee-main", "absoluteUrl strips query");
ok(clampDescription("word ".repeat(80)).length <= 160, "description clamped to 160");

if (failed) { console.error(`\n${failed} check(s) failed`); process.exit(1); }
console.log("\nAll JSON-LD checks passed");
