/**
 * npm run db:import-ipu [-- --refresh] [--hidden] [--dry-run] [--no-codes]
 *
 * Imports GGSIPU affiliated institutions + programmes from the OFFICIAL website (https://www.ipu.ac.in):
 *   1. /affiliation_branch.php            -> finds the latest "List of Self-Financing / Govt. Institutes" PDF (re-sync = just re-run)
 *   2. that PDF                           -> institutes (name, address, pincode), their programmes, duration, intake
 *   3. /all_programmes.php                -> the official programme labels
 *   4. /adm2026/*.php admission notices   -> programme (CET) codes such as 131 = B.Tech (evidence kept per code)
 * Everything is cached under .data/imports/ (gitignored); re-runs are offline unless --refresh is given.
 *
 * Rules: never invent. Fields the source does not publish stay NULL (the institute PDF has no institution code, no website,
 * no fee). Existing curated colleges are matched by normalised name and only get EMPTY fields filled + source metadata;
 * verified fields are never overwritten. New colleges are inserted with verified=false.
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import * as cheerio from "cheerio";
import { loadEnv } from "./_env";
import { chunk, fetchCached, flag, nameKey, slugify, sleep, startRun } from "./lib/import-common";
import { parseInstitutePdf, type PdfInstitute } from "./lib/ipu-pdf";
import { courseKey, inferDept, inferLevel, inferStream, parseDuration } from "./lib/catalog";
import { linkCollegesToGeo } from "./lib/geo-link";
import { deptSlug } from "../src/data/colleges";

const BASE = "https://www.ipu.ac.in";
const AFFIL_URL = `${BASE}/affiliation_branch.php`;
const PROGRAMMES_URL = `${BASE}/all_programmes.php`;
const CODE_PAGES = ["adm2026seat.php", "adm2026notices.php", "adm2026management.php", "adm2026cetmain.php", "adm2026main.php"].map((p) => `${BASE}/adm2026/${p}`);
const AFFILIATION = "Guru Gobind Singh Indraprastha University (GGSIPU)";

/** Labels for the programme codes. A code is only stored when a fetched official admission page title actually mentions it. */
const CODE_INFO: Record<string, { label: string; level: "UG" | "PG" | "Diploma" | "PhD" }> = {
  "101": { label: "MBA", level: "PG" }, "102": { label: "Post Graduate Medical Courses (PGMC: MD/MS/MCh/DM)", level: "PG" }, "103": { label: "MBBS", level: "UG" },
  "105": { label: "MCA", level: "PG" }, "109": { label: "MPO (Master of Prosthetics & Orthotics)", level: "PG" }, "112": { label: "LLM", level: "PG" }, "114": { label: "BCA", level: "UG" },
  "115": { label: "B.Sc (Hons) Nursing", level: "UG" }, "119": { label: "Paramedical (BPT/BOT/BPO/BMLS/BASLP)", level: "UG" }, "121": { label: "BA LLB / BBA LLB / LLB", level: "UG" },
  "122": { label: "B.Ed", level: "UG" }, "124": { label: "Paramedical (BPT/BOT/BPO/BMLS/BASLP)", level: "UG" }, "125": { label: "BBA", level: "UG" }, "126": { label: "BA (JMC)", level: "UG" },
  "127": { label: "BHMCT", level: "UG" }, "128": { label: "Lateral Entry B.Tech", level: "UG" }, "130": { label: "B.Tech (Biotechnology)", level: "UG" }, "131": { label: "B.Tech", level: "UG" },
  "138": { label: "Lateral Entry B.Pharm", level: "UG" }, "142": { label: "BMS", level: "UG" }, "146": { label: "B.Com (Hons)", level: "UG" }, "153": { label: "BAMS", level: "UG" },
  "154": { label: "BHMS", level: "UG" }, "159": { label: "B.Ed (Special Education)", level: "UG" }, "161": { label: "BA B.Ed", level: "UG" }, "166": { label: "Master in Clinical Psychology", level: "PG" },
  "167": { label: "PG Diploma in Rehabilitation Psychology (PGDRP)", level: "Diploma" }, "169": { label: "Bachelor of Optometry", level: "UG" }, "176": { label: "PGD in Yoga Therapy", level: "Diploma" },
  "184": { label: "BA (English)", level: "UG" }, "189": { label: "M.Pharm", level: "PG" }, "190": { label: "D.Pharm", level: "Diploma" }, "196": { label: "Post Graduate Ayurveda Courses (PGAC)", level: "PG" },
  "197": { label: "BA (Economics)", level: "UG" }, "451": { label: "BA in Liberal Arts", level: "UG" }, "700": { label: "Post Graduate Homoeopathy Courses (PGHC)", level: "PG" },
};

/** Programme name -> programme code, only for unambiguous patterns. */
function codeFor(name: string): string | null {
  const n = name.trim();
  const rules: [RegExp, string][] = [
    [/^(le|l\.e\.?)[\s-]*b\.?\s?tech|lateral/i, "128"], [/^b\.?\s?tech.*bio/i, "130"], [/^b\.?\s?tech/i, "131"], [/^mba/i, "101"], [/^(ba|bba)\s*ll|^ll\.?\s?b/i, "121"],
    [/^bba/i, "125"], [/^bca/i, "114"], [/^mca/i, "105"], [/^b\.?\s?com/i, "146"], [/^ll\.?\s?m/i, "112"], [/^b\.?\s?ed\.?\s*\(\s*spl/i, "159"], [/^b\.?\s?ed/i, "122"],
    [/^(b\.?\s?a\.?\s*b\.?\s?ed|b\.?\s?a\.?\s*b\.?ed|itep)/i, "161"], [/^bms/i, "142"], [/^bhmct/i, "127"], [/^mbbs/i, "103"], [/^bams/i, "153"], [/^bhms/i, "154"],
    [/^m\.?\s?pharm/i, "189"], [/^d\.?\s?pharm|^diploma in pharmacy/i, "190"], [/^b\.?\s?sc\.?\s*\(?\s*(h\.?\)?\s*)?\(?nursing/i, "115"], [/^b\.?\s?a\.?\s*\(\s*eco/i, "197"],
    [/^b\.?\s?a\.?\s*\(\s*eng/i, "184"], [/liberal arts/i, "451"], [/^b\.?\s?a\.?\s*\(\s*jmc/i, "126"], [/^m\.?\s?d\.?\s*\(\s*hom/i, "700"],
  ];
  for (const [re, code] of rules) if (re.test(n)) return code;
  return null;
}

const abs = (href: string, base = BASE) => new URL(href, base + "/").toString();
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

export async function importIpu(): Promise<Record<string, unknown>> {
  const dry = !!flag("dry-run");
  const { db, dbReady } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  await dbReady();
  const gaps: string[] = [];
  const stats: Record<string, unknown> = { source: BASE, gaps };

  // ---- 1. find the latest institutes PDF ------------------------------------------------------
  const aff = await fetchCached(AFFIL_URL, "ipu/affiliation_branch.html");
  const $a = cheerio.load(aff.bytes.toString("utf8"));
  let pdfHref = "", session = "";
  $a("a[href$='.pdf']").each((_, el) => {
    if (pdfHref) return;
    const row = $a(el).closest("tr");
    const text = tidy(row.text());
    const m = /(20\d\d)\s*-\s*(20\d\d)/.exec(text);
    if (/institutes?/i.test($a(el).text()) && m) { pdfHref = $a(el).attr("href") as string; session = `${m[1]}-${m[2].slice(2)}`; }
  });
  if (!pdfHref) throw new Error("could not find the institutes PDF link on affiliation_branch.php");
  const pdfUrl = abs(encodeURI(decodeURI(pdfHref)));
  const pdf = await fetchCached(pdfUrl, `ipu/institutes-${session}.pdf`);
  stats.institutesPdf = pdfUrl; stats.session = session;
  console.log(`[ipu] institutes PDF ${session}: ${pdfUrl} (${pdf.bytes.length} bytes, ${pdf.fromCache ? "cached" : "downloaded"})`);

  const run = await startRun("ipu.institutes", session, pdfUrl, pdf.sha256);
  const meta = { sourceUrl: pdfUrl, fetchedAt: pdf.fetchedAt, importRunId: run.id };

  const parsed = await parseInstitutePdf(pdf.bytes);
  const institutes = parsed.institutes.filter((i) => i.name.length >= 5);
  stats.institutesParsed = institutes.length;
  stats.programmeRowsParsed = institutes.reduce((a, i) => a + i.programmes.length, 0);
  gaps.push(...parsed.warnings);

  // ---- 2. official programme labels + codes ---------------------------------------------------
  const prog = await fetchCached(PROGRAMMES_URL, "ipu/all_programmes.html");
  const $p = cheerio.load(prog.bytes.toString("utf8"));
  const officialLabels = [...new Set($p("div[style*='flex-wrap'] li, table.table-box li").map((_, el) => tidy($p(el).text())).get().filter(Boolean))];
  stats.officialProgrammeLabels = officialLabels.length;

  const evidence = new Map<string, { title: string; page: string }[]>();
  const foundCodes = new Set<string>();
  if (!flag("no-codes")) {
    for (const page of CODE_PAGES) {
      let total = 1;
      for (let pg = 1; pg <= total && pg <= 6; pg++) {
        const url = `${page}?limit=100&page=${pg}`;
        let html = "";
        try { html = (await fetchCached(url, `ipu/codes/${slugify(page.split("/").pop() as string)}-${pg}.html`, { delayMs: 1200 })).bytes.toString("utf8"); } catch (e) { gaps.push(`code page failed: ${url}`); break; }
        const $ = cheerio.load(html);
        const m = /Page\s+\d+\s+of\s+(\d+)/i.exec($("body").text());
        total = m ? Number(m[1]) : 1;
        $("a").each((_, el) => {
          const title = tidy($(el).text());
          const re = /(?:prog(?:ramme)?\.?\s*code|cet\s*code|code)\s*[-:.]?\s*(\d{3})(?:\s*\/\s*(\d{3}))?/gi;
          let mm: RegExpExecArray | null;
          while ((mm = re.exec(title))) for (const c of [mm[1], mm[2]].filter(Boolean) as string[]) {
            foundCodes.add(c);
            const list = evidence.get(c) ?? [];
            if (list.length < 3 && !list.some((e) => e.title === title)) list.push({ title: title.slice(0, 200), page: url });
            evidence.set(c, list);
          }
        });
      }
    }
  }
  const unlabelled = [...foundCodes].filter((c) => !CODE_INFO[c]).sort();
  const labelledNoEvidence = Object.keys(CODE_INFO).filter((c) => !foundCodes.has(c));
  stats.codesFound = foundCodes.size; stats.codesStored = Object.keys(CODE_INFO).filter((c) => foundCodes.has(c)).length;
  if (unlabelled.length) gaps.push(`programme codes seen on admission pages but not labelled (not stored): ${unlabelled.join(", ")}`);
  if (labelledNoEvidence.length && !flag("no-codes")) gaps.push(`known labels without evidence in this crawl (not stored): ${labelledNoEvidence.join(", ")}`);

  if (dry) {
    await run.finish({ ...stats, dryRun: true }, "partial", "dry run");
    return stats;
  }

  // ---- 3. programme codes ---------------------------------------------------------------------
  for (const code of Object.keys(CODE_INFO).filter((c) => foundCodes.has(c))) {
    const i = CODE_INFO[code];
    await db.insert(T.ipuProgrammeCodes).values({ code, label: i.label, level: i.level, evidence: evidence.get(code) ?? [], sourceUrl: evidence.get(code)?.[0]?.page ?? null, fetchedAt: meta.fetchedAt, importRunId: run.id })
      .onConflictDoUpdate({ target: T.ipuProgrammeCodes.code, set: { evidence: sql`excluded.evidence`, sourceUrl: sql`excluded.source_url`, fetchedAt: sql`excluded.fetched_at`, importRunId: sql`excluded.import_run_id`, label: sql`excluded.label`, level: sql`excluded.level` } });
  }

  // ---- 4. departments + courses (programme catalog) -------------------------------------------
  const deptTitles = ["Engineering & Technology", "Medical & Allied Sciences", "Management", "Law", "Computer Applications & IT", "Education", "Journalism & Media", "Design & Architecture", "Hospitality & Tourism", "Commerce & Arts", "Other"];
  for (const [i, t] of deptTitles.entries()) await db.insert(T.departments).values({ slug: deptSlug(t), title: t, sortOrder: i }).onConflictDoNothing({ target: T.departments.slug });
  const depts = await db.select().from(T.departments);
  const deptId = new Map(depts.map((d) => [d.title, d.id]));

  type ProgAgg = { name: string; occurrences: { duration: string | null }[]; official: boolean };
  const progAgg = new Map<string, ProgAgg>();
  const addProg = (name: string, duration: string | null, official: boolean) => {
    const k = courseKey(name);
    const a = progAgg.get(k) ?? { name, occurrences: [], official: false };
    a.occurrences.push({ duration }); a.official ||= official;
    progAgg.set(k, a);
  };
  for (const l of officialLabels) addProg(l, null, true);
  for (const i of institutes) for (const p of i.programmes) addProg(p.name, p.duration, false);

  const existingCourses = await db.select().from(T.courses);
  const courseByKey = new Map<string, (typeof existingCourses)[number]>();
  for (const c of existingCourses) { courseByKey.set(courseKey(c.name), c); for (const a of c.aliases) courseByKey.set(courseKey(a), c); }
  const usedSlugs = new Set(existingCourses.map((c) => c.slug).filter(Boolean) as string[]);
  const courseIdByKey = new Map<string, string>();
  let coursesCreated = 0, coursesMatched = 0;
  for (const [k, a] of progAgg) {
    const hit = courseByKey.get(k);
    if (hit) {
      coursesMatched++;
      courseIdByKey.set(k, hit.id);
      const code = codeFor(a.name);
      const patch: Partial<typeof T.courses.$inferInsert> = {};
      if (!hit.ipuProgrammeCode && code && foundCodes.has(code)) patch.ipuProgrammeCode = code;
      if (!hit.sourceUrl) { patch.sourceUrl = pdfUrl; patch.fetchedAt = meta.fetchedAt; patch.importRunId = run.id; }
      if (Object.keys(patch).length) await db.update(T.courses).set(patch).where(eq(T.courses.id, hit.id));
      continue;
    }
    const dept = inferDept(a.name);
    const level = inferLevel(a.name) ?? "UG";
    const durations = [...new Set(a.occurrences.map((o) => o.duration).filter(Boolean))] as string[];
    const dur = durations.length === 1 ? parseDuration(durations[0]) : null; // only when every college agrees
    let slug = slugify(a.name) || `programme-${coursesCreated}`;
    for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(a.name)}-${n}`;
    usedSlugs.add(slug);
    const code = codeFor(a.name);
    const [row] = await db.insert(T.courses).values({
      departmentId: deptId.get(dept) as string, name: a.name, level, slug, stream: inferStream(a.name), durationText: dur?.text ?? null, durationMonths: dur?.months ?? null,
      ipuProgrammeCode: code && foundCodes.has(code) ? code : null, sortOrder: 1000 + coursesCreated, ...meta,
      sourceUrl: a.official && !a.occurrences.some((o) => o.duration) ? PROGRAMMES_URL : pdfUrl,
    }).onConflictDoNothing().returning({ id: T.courses.id });
    if (row) { courseIdByKey.set(k, row.id); coursesCreated++; }
    else { // (department,name) already exists under another key: link to it
      const [ex] = await db.select({ id: T.courses.id }).from(T.courses).where(and(eq(T.courses.departmentId, deptId.get(dept) as string), eq(T.courses.name, a.name))).limit(1);
      if (ex) courseIdByKey.set(k, ex.id);
    }
  }
  stats.coursesCreated = coursesCreated; stats.coursesMatched = coursesMatched;

  // ---- 5. colleges ----------------------------------------------------------------------------
  const existing = await db.select().from(T.colleges).where(isNull(T.colleges.deletedAt));
  const cities = await db.select().from(T.cities);
  const states = await db.select().from(T.states);
  const pins = new Map<string, typeof T.pincodes.$inferSelect>();
  for (const p of await db.select().from(T.pincodes)) if (!pins.has(p.pincode)) pins.set(p.pincode, p);
  const tokens = (s: string) => new Set(nameKey(s).split(" ").filter((t) => t.length > 1));
  const jaccard = (a: Set<string>, b: Set<string>) => { let i = 0; for (const t of a) if (b.has(t)) i++; return i / (a.size + b.size - i || 1); };
  const bySlug = new Set(existing.map((c) => c.slug));

  // disambiguate duplicate names inside the list (e.g. two "College of Nursing")
  const dupCount = new Map<string, number>();
  for (const i of institutes) dupCount.set(nameKey(i.name), (dupCount.get(nameKey(i.name)) ?? 0) + 1);
  const display = (i: PdfInstitute): string => {
    if ((dupCount.get(nameKey(i.name)) ?? 0) < 2) return i.name;
    const seg = i.address.split(",")[0]?.trim();
    return seg && !/^\d/.test(seg) && seg.length < 60 ? `${i.name} (${seg})` : i.pincode ? `${i.name} (${i.pincode})` : i.name;
  };
  const cityFor = (i: PdfInstitute): typeof cities[number] | null => {
    const addr = ` ${i.address.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
    let best: (typeof cities)[number] | null = null;
    for (const c of cities) for (const nm of [c.name, ...c.aliases]) {
      const k = ` ${nm.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
      if (addr.includes(k) && (!best || (c.kind === "city" && best.kind !== "city" && nm.length >= best.name.length - 3) || nm.length > best.name.length + 2)) best = c;
    }
    if (best?.region === "delhi") return cities.find((c) => c.slug === "delhi") ?? best; // districts of Delhi all read as "Delhi" for the college city
    if (best) return best;
    const p = i.pincode ? pins.get(i.pincode) : undefined;
    if (p?.cityId) return cities.find((c) => c.id === p.cityId) ?? null;
    if (i.pincode?.startsWith("110")) return cities.find((c) => c.slug === "delhi") ?? null;
    return null;
  };

  let created = 0, matched = 0, linkedProgrammes = 0, createdProgrammes = 0, refreshedProgrammes = 0;
  const nearMiss: string[] = [];
  const collegeIdFor = new Map<number, string>();
  for (const inst of institutes) {
    const name = display(inst);
    const kA = nameKey(name);
    // "Foo Institute (Formerly Bar Institute)": try both names
    const formerly = /\(\s*formerly\s+([^)]+)\)?/i.exec(name)?.[1]?.trim();
    const primary = name.replace(/\(\s*formerly[^)]*\)?/i, "").trim();
    const keys = [kA, nameKey(primary), ...(formerly ? [nameKey(formerly)] : [])];
    let hit = existing.find((c) => keys.includes(nameKey(c.name)) || (c.shortName && keys.includes(nameKey(c.shortName))));
    if (!hit) {
      const tA = tokens(name);
      const scored = existing.map((c) => ({ c, s: jaccard(tA, tokens(c.name)) })).sort((a, b) => b.s - a.s)[0];
      if (scored && (scored.s >= 0.9 || (scored.s >= 0.75 && inst.pincode && scored.c.pincode === inst.pincode))) hit = scored.c;
      else if (scored && scored.s >= 0.55) nearMiss.push(`${name} ~ ${scored.c.name} (${scored.s.toFixed(2)})`);
    }
    const city = cityFor(inst);
    const state = city ? states.find((s) => s.id === city.stateId) : undefined;
    const pin = inst.pincode ? pins.get(inst.pincode) : undefined;
    let collegeId: string;
    if (hit) {
      matched++;
      collegeId = hit.id;
      const patch: Partial<typeof T.colleges.$inferInsert> = {};
      if (!hit.pincode && inst.pincode) patch.pincode = inst.pincode;
      if (!hit.pincodeId && pin) patch.pincodeId = pin.id;
      if (!hit.cityId && city) patch.cityId = city.id;
      if (!hit.stateId && (state ?? pin)) patch.stateId = state?.id ?? pin?.stateId;
      if (!hit.address && inst.address) patch.address = inst.address;
      if (!hit.sourceUrl) { patch.sourceUrl = pdfUrl; patch.fetchedAt = meta.fetchedAt; patch.importRunId = run.id; }
      if (Object.keys(patch).length) await db.update(T.colleges).set(patch).where(eq(T.colleges.id, hit.id));
    } else {
      let slug = slugify(name);
      for (let n = 2; bySlug.has(slug); n++) slug = `${slugify(name)}-${n}`;
      bySlug.add(slug);
      const [row] = await db.insert(T.colleges).values({
        slug, name, category: "ipu", ownership: inst.section === "government" ? "Government" : "Private", city: city?.name ?? null, state: state?.name ?? null,
        address: inst.address || null, affiliation: AFFILIATION, sources: [pdfUrl], verified: false, hidden: !!flag("hidden"), sortOrder: 5000 + inst.no + (inst.section === "government" ? 500 : 0),
        pincode: inst.pincode, pincodeId: pin?.id ?? null, cityId: city?.id ?? null, stateId: state?.id ?? pin?.stateId ?? null, ...meta,
      }).returning({ id: T.colleges.id });
      collegeId = row.id; created++;
    }
    collegeIdFor.set(inst.no + (inst.section === "government" ? 1000 : 0), collegeId);

    // programmes of this college
    const have = await db.select().from(T.collegeProgrammes).where(and(eq(T.collegeProgrammes.collegeId, collegeId), isNull(T.collegeProgrammes.deletedAt)));
    const haveByKey = new Map(have.map((h) => [courseKey(h.name), h]));
    const usedCourse = new Set(have.map((h) => h.courseId).filter(Boolean) as string[]);
    for (const [idx, p] of inst.programmes.entries()) {
      const k = courseKey(p.name);
      const courseId = courseIdByKey.get(k) ?? null;
      const dur = parseDuration(p.duration);
      const h = haveByKey.get(k) ?? (courseId ? have.find((x) => x.courseId === courseId) : undefined);
      if (h) {
        const patch: Partial<typeof T.collegeProgrammes.$inferInsert> = {};
        if (!h.courseId && courseId && !usedCourse.has(courseId)) { patch.courseId = courseId; usedCourse.add(courseId); linkedProgrammes++; }
        if (h.sourceUrl) { // an earlier import of ours: refresh from the newest list
          Object.assign(patch, { duration: dur?.text ?? h.duration, intake: p.intake ?? h.intake, seats: p.intake ? Number(p.intake) : h.seats, ...meta, active: true });
          refreshedProgrammes++;
        } else { patch.sourceUrl = pdfUrl; patch.fetchedAt = meta.fetchedAt; patch.importRunId = run.id; if (!h.duration && dur) patch.duration = dur.text; if (!h.intake && p.intake) patch.intake = p.intake; if (!h.seats && p.intake) patch.seats = Number(p.intake); }
        if (Object.keys(patch).length) await db.update(T.collegeProgrammes).set(patch).where(eq(T.collegeProgrammes.id, h.id));
        continue;
      }
      const dept = inferDept(p.name);
      const link = courseId && !usedCourse.has(courseId) ? courseId : null;
      if (link) usedCourse.add(link);
      await db.insert(T.collegeProgrammes).values({
        collegeId, name: p.name, dept, level: inferLevel(p.name) ?? "UG", duration: dur?.text ?? null, intake: p.intake, seats: p.intake ? Number(p.intake) : null,
        sortOrder: 100 + idx, courseId: link, ...meta,
      });
      createdProgrammes++;
    }
  }
  stats.collegesCreated = created; stats.collegesMatchedExisting = matched; stats.programmesCreated = createdProgrammes; stats.programmesLinkedToCatalog = linkedProgrammes; stats.programmesRefreshed = refreshedProgrammes;
  stats.nearMissesForReview = nearMiss;
  const matchedIds = new Set(collegeIdFor.values());
  stats.existingIpuCollegesNotInOfficialList = existing.filter((c) => c.category === "ipu" && !matchedIds.has(c.id)).map((c) => c.name);
  gaps.push("institution codes: the official institute list publishes none (colleges.ipu_code stays NULL)");
  gaps.push("website, email, phone, established year and fees are not in the official list (left NULL)");
  gaps.push(`${institutes.filter((i) => !i.pincode).length} institutes have no pincode in the official address; ${institutes.filter((i) => !cityFor(i)).length} have no resolvable city`);
  gaps.push("University schools (USICT, USMS ...) are not imported: the PDF merges their programme cells so the school-to-programme mapping is ambiguous");

  const geo = await linkCollegesToGeo();
  stats.geoLinked = geo.linked;
  await run.finish(stats, gaps.length ? "partial" : "success");
  void chunk; void sleep;
  return stats;
}

if (require.main === module) {
  loadEnv();
  importIpu()
    .then(async (s) => { console.log("[ipu] done", JSON.stringify(s, null, 2)); const { closeDb } = await import("../src/server/db/client"); await closeDb(); })
    .catch((e) => { console.error("[ipu] failed:", e instanceof Error ? e.stack : e); process.exit(1); });
}
