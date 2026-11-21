// Pure (client/server safe) helpers for programmatic SEO landing pages: city groups, course matching,
// and data-driven copy. Nothing here invents numbers: every figure comes from the college list passed in.
import { CATEGORY_LABEL, CATEGORY_SHORT, type College, type CollegeCategory } from "./colleges";
import { COURSES, type CourseDef, type Faq } from "./seo/courses";

export const ADMISSION_YEAR = 2027;
/** Pages with fewer matching colleges are not generated (notFound) and not listed in the sitemap. */
export const MIN_CITY_COLLEGES = 3;
export const MIN_COMBO_COLLEGES = 3;
export const MIN_COURSE_COLLEGES = 1;

export type { CourseDef, Faq };

// ------------------------------------------------------------------------------------------ cities
const CITY_ALIAS: Record<string, string> = { "new delhi": "Delhi", delhi: "Delhi", gurgaon: "Gurugram", gurugram: "Gurugram", noida: "Noida" };
const CITY_STATE: Record<string, string> = { Delhi: "Delhi", Noida: "Uttar Pradesh", "Greater Noida": "Uttar Pradesh", Ghaziabad: "Uttar Pradesh", Gurugram: "Haryana", Faridabad: "Haryana", Sonipat: "Haryana" };
/** Short neutral location notes (geography only). */
const CITY_NOTE: Record<string, string> = {
  Delhi: "Delhi is the home of Guru Gobind Singh Indraprastha University (GGSIPU), and its affiliated colleges are spread across the city.",
  Noida: "Noida lies in Gautam Buddh Nagar district of Uttar Pradesh, next to Delhi, and is home to several private universities and engineering campuses.",
  "Greater Noida": "Greater Noida is in Gautam Buddh Nagar district of Uttar Pradesh and hosts a cluster of private universities and institutes.",
  Ghaziabad: "Ghaziabad is in Uttar Pradesh on the eastern edge of the National Capital Region, with campuses along the Delhi border and the Meerut road.",
  Gurugram: "Gurugram is a Haryana city in the National Capital Region, known for its corporate offices and private institutions.",
  Faridabad: "Faridabad is an industrial city in Haryana on the southern side of Delhi.",
};

export const slugOf = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Canonical city name (merges "New Delhi" into "Delhi"). */
export function cityName(raw: string): string {
  const k = raw.trim().toLowerCase();
  return CITY_ALIAS[k] ?? raw.trim();
}
export const cityOf = (c: College) => cityName(c.city);

export type CityGroup = { slug: string; name: string; state: string; colleges: College[] };

/** Every city in the data (any size), largest first. */
export function allCityGroups(colleges: College[]): CityGroup[] {
  const m = new Map<string, CityGroup>();
  for (const c of colleges) {
    const name = cityOf(c);
    const g = m.get(name) ?? { slug: slugOf(name), name, state: CITY_STATE[name] ?? c.state ?? "", colleges: [] };
    g.colleges.push(c);
    m.set(name, g);
  }
  return [...m.values()].sort((a, b) => b.colleges.length - a.colleges.length || a.name.localeCompare(b.name));
}
/** Cities that qualify for an indexable page (>= MIN_CITY_COLLEGES). */
export const cityPages = (colleges: College[]) => allCityGroups(colleges).filter((g) => g.colleges.length >= MIN_CITY_COLLEGES);

// ------------------------------------------------------------------------------------------ courses
export function normProgramme(name: string) {
  return name.toLowerCase().replace(/\./g, "").replace(/[–—\-]/g, " ").replace(/\s+/g, " ").trim();
}
export function collegeOffers(c: College, def: CourseDef): boolean {
  return c.programmeList.some((p) => {
    const n = normProgramme(p.name);
    return def.test.test(n) && !(def.exclude && def.exclude.test(n));
  });
}
export const collegesForCourse = (colleges: College[], def: CourseDef) => colleges.filter((c) => collegeOffers(c, def));
export const courseHasPage = (colleges: College[], def: CourseDef) => collegesForCourse(colleges, def).length >= MIN_COURSE_COLLEGES;

export type ComboKey = { course: string; city: string };
/** Course x city combos with at least MIN_COMBO_COLLEGES colleges. */
export function comboPages(colleges: College[]): (ComboKey & { count: number })[] {
  const out: (ComboKey & { count: number })[] = [];
  const cities = allCityGroups(colleges);
  for (const def of COURSES) {
    const offering = collegesForCourse(colleges, def);
    for (const g of cities) {
      const n = offering.filter((c) => cityOf(c) === g.name).length;
      if (n >= MIN_COMBO_COLLEGES) out.push({ course: def.slug, city: g.slug, count: n });
    }
  }
  return out;
}

/** Courses (with counts) offered in a city, most colleges first. */
export function coursesInCity(list: College[], limit = 99) {
  return COURSES.map((def) => ({ def, n: collegesForCourse(list, def).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, limit);
}

// ------------------------------------------------------------------------------------------ copy helpers
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function joinList(items: string[], and = "and") {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}
export function categoryCounts(list: College[]) {
  const o: Record<CollegeCategory, number> = { ipu: 0, "ncr-private": 0, deemed: 0 };
  for (const c of list) o[c.category]++;
  return o;
}
/** "IPU & Private" style phrase for the headings, based on what the list actually contains. */
export function categoryPhrase(list: College[]) {
  const k = categoryCounts(list);
  const parts: string[] = [];
  if (k.ipu) parts.push("IPU");
  if (k["ncr-private"]) parts.push("Private");
  if (k.deemed) parts.push("Deemed");
  return parts.length ? joinList(parts, "&") : "";
}
const COMMON_DOC_FAQ = "Keep your Class 10 and Class 12 marksheets, the entrance exam scorecard and admit card, Aadhaar or other photo ID, category or EWS certificate if applicable, domicile or residence proof, recent photographs, and migration or transfer certificates where required. Scanned copies and originals are both needed.";

function feeLines(list: College[], n = 3) {
  return list.filter((c) => c.approxFee?.text).slice(0, n).map((c) => `${c.shortName}: ${c.approxFee!.text}`);
}

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** Intro paragraphs for a city page, composed from the data; wording varies by city. */
export function cityIntro(g: CityGroup, year = ADMISSION_YEAR): string[] {
  const list = g.colleges;
  const k = categoryCounts(list);
  const mix = [k.ipu && `${plural(k.ipu, "IPU-affiliated college")}`, k["ncr-private"] && `${plural(k["ncr-private"], "private university or college", "private universities and colleges")}`, k.deemed && `${plural(k.deemed, "deemed university", "deemed universities")}`].filter(Boolean) as string[];
  const top = coursesInCity(list, 5);
  const topNames = top.map((t) => t.def.short);
  const note = CITY_NOTE[g.name] ?? `${g.name} is in ${g.state || "the Delhi-NCR region"}.`;
  const v = hash(g.name) % 3;
  const single = mix.length === 1;
  const mixAll = single ? `all of them ${mix[0].replace(/^\d+ /, "")}` : joinList(mix);
  const first =
    v === 0
      ? `Our directory lists ${plural(list.length, "college")} in ${g.name}: ${mixAll}. ${note}`
      : v === 1
        ? `${note} We currently track ${plural(list.length, "college")} here, ${single ? mixAll : `made up of ${mixAll}`}.`
        : `If you are comparing options in ${g.name}, start with the ${list.length} colleges we list for the city: ${mixAll}. ${note}`;
  const second = topNames.length
    ? v === 0
      ? `The programmes that appear most often among them are ${joinList(topNames)}. Use the course chips below to jump to a course, or filter the list by college type.`
      : v === 1
        ? `Across these colleges the most common programmes in our data are ${joinList(topNames)}. Each college page shows its full programme list, affiliation and approvals.`
        : `Popular programmes here include ${joinList(topNames)}, based on the programme lists of the colleges. Open a college to see everything it offers.`
    : `Open any college below to see its programme list, affiliation and approvals.`;
  const fees = feeLines(list, 2);
  const third = `${fees.length ? `Where a college publishes an approximate fee on its official page we show it, for example ${fees.join("; ")}. ` : "Many colleges do not publish a full fee table, so we show an approximate fee only where an official source exists. "}Admission for ${year} usually runs through entrance-based counselling (IPU CET, JEE Main, CUET) or the university's own process; confirm every date, fee and seat count on the official notice before you apply.`;
  return [first, second, third];
}

export function cityFaqs(g: CityGroup, year = ADMISSION_YEAR): Faq[] {
  const list = g.colleges;
  const k = categoryCounts(list);
  const top = coursesInCity(list, 6).map((t) => t.def.short);
  const fees = feeLines(list, 3);
  return [
    { q: `How many colleges are listed in ${g.name}?`, a: `We list ${plural(list.length, "college")} in ${g.name}${k.ipu ? `, including ${plural(k.ipu, "IPU-affiliated college")}` : ""}${k["ncr-private"] ? `, ${plural(k["ncr-private"], "private institution")}` : ""}${k.deemed ? ` and ${plural(k.deemed, "deemed university", "deemed universities")}` : ""}. The list grows as we verify more official sources.` },
    { q: `Which courses can I study in ${g.name}?`, a: top.length ? `Programmes that appear most often are ${joinList(top)}. The exact programme list, intake and approvals differ for each college, so open the college page and confirm with the admission office.` : `Open a college page to see its programme list and confirm it with the admission office.` },
    { q: `Are there IPU-affiliated colleges in ${g.name}?`, a: k.ipu ? `Yes, our directory lists ${plural(k.ipu, "IPU-affiliated college")} in ${g.name}. Admission to these colleges is through GGSIPU counselling, usually on the basis of IPU CET, JEE Main or CUET scores depending on the course.` : `We do not list an IPU-affiliated college in ${g.name} at present. The colleges here are private or deemed universities with their own admission processes; IPU-affiliated colleges are mostly in Delhi and nearby.` },
    { q: `What are the fees of colleges in ${g.name}?`, a: fees.length ? `Fees depend on the course and college. The approximate figures we have from official sources include ${fees.join("; ")}. Always ask for the full fee for all years, including hostel, exam and other charges, in writing.` : `Fees depend on the course and college, and many colleges do not publish a complete fee table. Ask for the full fee for all years, including hostel and exam charges, in writing before paying anything.` },
    { q: `How do I get admission to a college in ${g.name} for ${year}?`, a: `Check which entrance score your target course accepts (for B.Tech usually JEE Main, for BBA, BCA, law and several other courses IPU CET or CUET, and for MBA scores such as CAT, MAT or CMAT), register for the counselling or the college's own process, upload documents and pay the fee only through official channels. Verify dates on the official notice.` },
    { q: "Which documents are required?", a: COMMON_DOC_FAQ },
    { q: `Can I get help shortlisting colleges in ${g.name}?`, a: `Yes. Fill in the enquiry form on this page and a counsellor will help you compare colleges by course, fee and eligibility. Counselling help does not guarantee admission; seats are allotted by the university or college.` },
  ];
}

export function comboIntro(def: CourseDef, g: CityGroup, list: College[], year = ADMISSION_YEAR): string[] {
  const k = categoryCounts(list);
  const mix = [k.ipu && `${k.ipu} IPU-affiliated`, k["ncr-private"] && `${k["ncr-private"]} private`, k.deemed && `${k.deemed} deemed`].filter(Boolean) as string[];
  const v = hash(def.slug + g.name) % 2;
  const a = v === 0
    ? `${plural(list.length, "college")} in ${g.name} in our directory offer ${def.name}: ${joinList(mix)}. ${def.summary}`
    : `${def.summary} In ${g.name} we list ${plural(list.length, "college")} offering it (${joinList(mix)}).`;
  const fees = feeLines(list, 2);
  const b = `${def.name} takes ${def.duration.toLowerCase()}. ${def.routes[0]} ${fees.length ? `Approximate fees from official sources include ${fees.join("; ")}.` : "Check each college for its current fee."} Verify the ${year} dates and eligibility on the official notice.`;
  return [a, b];
}

export function comboFaqs(def: CourseDef, g: CityGroup, list: College[], year = ADMISSION_YEAR): Faq[] {
  const names = list.slice(0, 4).map((c) => c.shortName);
  return [
    { q: `Which colleges offer ${def.short} in ${g.name}?`, a: `Our directory lists ${plural(list.length, "college")}, including ${joinList(names)}. Open each college page to see approvals, fees and contact details.` },
    { q: `What is the eligibility for ${def.short} in ${g.name}?`, a: `${def.eligibility[0]} Individual colleges and the affiliating university may add conditions, so check the prospectus.` },
    { q: `How is admission to ${def.short} in ${g.name} done for ${year}?`, a: def.routes.join(" ") + " Confirm dates and the exact route on the official notice." },
    { q: `How long is ${def.short}?`, a: `${def.name} takes ${def.duration.toLowerCase()}.` },
    { q: "Which documents are required?", a: COMMON_DOC_FAQ },
    ...def.faqs.slice(0, 1),
  ];
}

export function courseFaqs(def: CourseDef, list: College[], year = ADMISSION_YEAR): Faq[] {
  const cities = allCityGroups(list).map((g) => g.name);
  const k = categoryCounts(list);
  return [
    { q: `What is ${def.short}?`, a: `${def.summary} ${def.name} takes ${def.duration.toLowerCase()}.` },
    { q: `What is the eligibility for ${def.short}?`, a: def.eligibility.join(" ") },
    { q: `How do I get admission to ${def.short} in ${year}?`, a: def.routes.join(" ") + " Confirm the schedule and accepted scores on the official notice." },
    { q: `Which colleges offer ${def.short} in Delhi-NCR?`, a: `We list ${plural(list.length, "college")} offering ${def.short}${cities.length ? ` across ${joinList(cities)}` : ""}${k.ipu ? `, including ${plural(k.ipu, "IPU-affiliated college")}` : ""}. Use the city filter on this page to narrow the list.` },
    { q: "Which documents are required?", a: COMMON_DOC_FAQ },
    ...def.faqs,
  ];
}

export const DOCUMENTS = [
  "Class 10 and Class 12 marksheets and passing certificates (or the latest result or admit card if appearing)",
  "Entrance exam scorecard and admit card (JEE Main, IPU CET, CUET or the relevant test)",
  "Graduation marksheets and degree or provisional certificate (for postgraduate courses and B.Ed or LLB)",
  "Aadhaar card or another government photo ID",
  "Category, EWS or PwD certificate, where applicable",
  "Domicile or residence proof where the counselling requires it",
  "Recent passport-size photographs and a scanned signature",
  "Transfer or migration certificate and character certificate, if the college asks for them",
];

export { COURSES, CATEGORY_LABEL, CATEGORY_SHORT };
