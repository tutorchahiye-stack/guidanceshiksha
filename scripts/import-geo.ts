/**
 * npm run db:import-geo [-- --scope ncr|all] [--refresh] [--no-areas]
 *
 * Imports states, districts/cities, pincodes (post offices) and Delhi localities from the India Post "All India Pincode
 * Directory" (data.gov.in dataset). data.gov.in needs a captcha/API key for the original CSV, so this reads the public
 * GitHub republication of the same file (see SOURCE_URL) and caches it in .data/imports/.
 *
 *   --scope ncr  (default)  all 36 states/UTs + Delhi and the NCR districts with all their pincodes
 *   --scope all             every district and every pincode in India (~157k rows)
 *
 * Idempotent: upserts by natural keys (state slug, state+city slug, pincode+office); admin edits to names/flags are kept
 * for states/cities/areas (only missing fields are filled); pincodes are refreshed from the source.
 */
import { eq, sql } from "drizzle-orm";
import { loadEnv } from "./_env";
import { chunk, fetchCached, flag, slugify, startRun } from "./lib/import-common";
import { linkCollegesToGeo } from "./lib/geo-link";

const SOURCE_URL = "https://raw.githubusercontent.com/dropdevrahul/pincodes-india/main/pincode.csv";
const DATASET = "data.gov.in: All India Pincode Directory (India Post), GitHub mirror dropdevrahul/pincodes-india";

const ISO: Record<string, [code: string, kind: "state" | "ut"]> = {
  "andaman and nicobar islands": ["AN", "ut"], "andhra pradesh": ["AP", "state"], "arunachal pradesh": ["AR", "state"], assam: ["AS", "state"],
  bihar: ["BR", "state"], chandigarh: ["CH", "ut"], chhattisgarh: ["CG", "state"], delhi: ["DL", "ut"], goa: ["GA", "state"], gujarat: ["GJ", "state"],
  haryana: ["HR", "state"], "himachal pradesh": ["HP", "state"], "jammu and kashmir": ["JK", "ut"], jharkhand: ["JH", "state"], karnataka: ["KA", "state"],
  kerala: ["KL", "state"], ladakh: ["LA", "ut"], lakshadweep: ["LD", "ut"], "madhya pradesh": ["MP", "state"], maharashtra: ["MH", "state"], manipur: ["MN", "state"],
  meghalaya: ["ML", "state"], mizoram: ["MZ", "state"], nagaland: ["NL", "state"], odisha: ["OD", "state"], puducherry: ["PY", "ut"], punjab: ["PB", "state"],
  rajasthan: ["RJ", "state"], sikkim: ["SK", "state"], "tamil nadu": ["TN", "state"], telangana: ["TS", "state"], "dadra and nagar haveli and daman and diu": ["DH", "ut"],
  tripura: ["TR", "state"], "uttar pradesh": ["UP", "state"], uttarakhand: ["UK", "state"], "west bengal": ["WB", "state"],
};

/** National Capital Region districts (NCR Planning Board). Keys: STATE|DISTRICT in upper case as in the dataset. */
const NCR_DISTRICTS = new Set([
  "HARYANA|FARIDABAD", "HARYANA|GURUGRAM", "HARYANA|PALWAL", "HARYANA|NUH", "HARYANA|ROHTAK", "HARYANA|SONIPAT", "HARYANA|REWARI", "HARYANA|JHAJJAR",
  "HARYANA|PANIPAT", "HARYANA|BHIWANI", "HARYANA|CHARKI DADRI", "HARYANA|MAHENDRAGARH", "HARYANA|JIND", "HARYANA|KARNAL",
  "UTTAR PRADESH|GAUTAM BUDDHA NAGAR", "UTTAR PRADESH|GHAZIABAD", "UTTAR PRADESH|MEERUT", "UTTAR PRADESH|BULANDSHAHR", "UTTAR PRADESH|BAGHPAT",
  "UTTAR PRADESH|HAPUR", "UTTAR PRADESH|MUZAFFARNAGAR", "UTTAR PRADESH|SHAMLI", "RAJASTHAN|ALWAR", "RAJASTHAN|BHARATPUR",
]);
/** Well-known city names that are not districts: [city, parent district key, state]. Public geography, not scraped. */
const NCR_CITIES: [string, string, string][] = [["Noida", "GAUTAM BUDDHA NAGAR", "UTTAR PRADESH"], ["Greater Noida", "GAUTAM BUDDHA NAGAR", "UTTAR PRADESH"]];
const ALIASES: Record<string, string[]> = { "HARYANA|GURUGRAM": ["Gurgaon"], "HARYANA|NUH": ["Mewat"], "HARYANA|CHARKI DADRI": ["Charkhi Dadri"], "UTTAR PRADESH|BULANDSHAHR": ["Bulandshahar"] };

const SMALL = new Set(["and", "of", "the"]);
const title = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\b(And|Of|The)\b/g, (w) => (SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w)).replace(/\s+/g, " ").trim();
/** Delhi districts come as CENTRAL / EAST ...: show them as "Central Delhi", "East Delhi" (New Delhi and Shahdara stay as they are). */
const districtName = (st: string, d: string) => { const t = title(d); return st === "DELHI" && !/delhi|shahdara/i.test(t) ? `${t} Delhi` : t; };
const stateName = (raw: string) => title(raw.replace(/^THE\s+/i, "").replace(/\s*&\s*/g, " and "));

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.length > 1 || row[0]) rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift() as string[];
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

const num = (v: string): number | null => { const n = Number(v); return v && v !== "NA" && Number.isFinite(n) ? n : null; };

export async function importGeo(): Promise<Record<string, unknown>> {
  const scope = flag("scope") === "all" ? "all" : "ncr";
  const { db, dbReady } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  await dbReady();

  const f = await fetchCached(SOURCE_URL, "geo/india-post-pincode.csv", { delayMs: 500 });
  console.log(`[geo] ${f.fromCache ? "cached" : "downloaded"} ${f.bytes.length} bytes (sha256 ${f.sha256.slice(0, 12)}…)`);
  const all = parseCsv(f.bytes.toString("utf8"));
  const run = await startRun("indiapost.pincodes", f.fetchedAt.toISOString().slice(0, 10), SOURCE_URL, f.sha256);
  const meta = { sourceUrl: SOURCE_URL, fetchedAt: f.fetchedAt, importRunId: run.id };
  const stats: Record<string, unknown> = { dataset: DATASET, scope, sourceRows: all.length };

  // ---- states (always all) -------------------------------------------------------------------
  const stateRaws = [...new Set(all.map((r) => r.StateName).filter(Boolean))].sort();
  const stateId = new Map<string, string>(); // raw StateName -> id
  for (const [i, raw] of stateRaws.entries()) {
    const name = stateName(raw);
    const iso = ISO[name.toLowerCase()];
    const [row] = await db.insert(T.states).values({ slug: slugify(name), name, code: iso?.[0] ?? null, kind: iso?.[1] ?? "state", sortOrder: i, ...meta })
      .onConflictDoUpdate({ target: T.states.slug, set: { code: sql`coalesce(${T.states.code}, excluded.code)`, sourceUrl: meta.sourceUrl, fetchedAt: meta.fetchedAt, importRunId: run.id } }).returning({ id: T.states.id });
    stateId.set(raw, row.id);
  }
  stats.states = stateRaws.length;

  // ---- scope + cities ------------------------------------------------------------------------
  const inScope = (r: Record<string, string>) => scope === "all" || r.StateName === "DELHI" || NCR_DISTRICTS.has(`${r.StateName}|${r.District.toUpperCase()}`);
  const rows = all.filter((r) => r.Pincode && /^\d{6}$/.test(r.Pincode) && r.OfficeName && r.StateName && inScope(r));
  const regionOf = (st: string, d: string): "delhi" | "ncr" | "other" => (st === "DELHI" ? "delhi" : NCR_DISTRICTS.has(`${st}|${d}`) ? "ncr" : "other");
  const districtKeys = new Map<string, { st: string; d: string }>();
  for (const r of rows) if (r.District && r.District !== "NA") districtKeys.set(`${r.StateName}|${r.District.toUpperCase()}`, { st: r.StateName, d: r.District.toUpperCase() });
  const cityId = new Map<string, string>(); // STATE|DISTRICT -> id
  const upCity = async (st: string, name: string, kind: "district" | "city", region: "delhi" | "ncr" | "other", extra: { parentId?: string; aliases?: string[]; sortOrder?: number } = {}) => {
    const [row] = await db.insert(T.cities).values({ stateId: stateId.get(st) as string, slug: slugify(name), name, kind, region, parentId: extra.parentId ?? null, aliases: extra.aliases ?? [], sortOrder: extra.sortOrder ?? 100, ...meta })
      .onConflictDoUpdate({ target: [T.cities.stateId, T.cities.slug], set: { sourceUrl: meta.sourceUrl, fetchedAt: meta.fetchedAt, importRunId: run.id, region } }).returning({ id: T.cities.id });
    return row.id;
  };
  // "Delhi" as the city people type; its 11 districts below
  const delhiCity = stateId.has("DELHI") ? await upCity("DELHI", "Delhi", "city", "delhi", { sortOrder: 0, aliases: ["New Delhi", "NCT of Delhi"] }) : null;
  let n = 0;
  for (const { st, d } of [...districtKeys.values()].sort((a, b) => (a.st + a.d).localeCompare(b.st + b.d))) {
    const reg = regionOf(st, d);
    const id = await upCity(st, districtName(st, d), "district", reg, { sortOrder: reg === "delhi" ? 10 : reg === "ncr" ? 50 : 100, aliases: ALIASES[`${st}|${d}`] });
    cityId.set(`${st}|${d}`, id);
    n++;
  }
  for (const [name, dist, st] of NCR_CITIES) {
    if (cityId.has(`${st}|${dist}`)) await upCity(st, name, "city", "ncr", { parentId: cityId.get(`${st}|${dist}`), sortOrder: 40 });
  }
  stats.cities = n + NCR_CITIES.length + (delhiCity ? 1 : 0);

  // ---- pincodes ------------------------------------------------------------------------------
  const seen = new Map<string, typeof T.pincodes.$inferInsert>();
  for (const r of rows) {
    const key = `${r.Pincode}|${r.OfficeName}`;
    if (seen.has(key)) continue;
    seen.set(key, {
      pincode: r.Pincode, officeName: r.OfficeName, officeType: r.OfficeType || null, deliveryStatus: r.Delivery || null, division: r.DivisionName || null, circle: r.CircleName || null,
      district: r.District && r.District !== "NA" ? title(r.District) : null, cityId: cityId.get(`${r.StateName}|${r.District.toUpperCase()}`) ?? null, stateId: stateId.get(r.StateName) as string,
      latitude: num(r.Latitude), longitude: num(r.Longitude), ...meta,
    });
  }
  const pinRows = [...seen.values()];
  let done = 0;
  for (const c of chunk(pinRows, 1000)) {
    await db.insert(T.pincodes).values(c).onConflictDoUpdate({
      target: [T.pincodes.pincode, T.pincodes.officeName],
      set: {
        officeType: sql`excluded.office_type`, deliveryStatus: sql`excluded.delivery_status`, division: sql`excluded.division`, circle: sql`excluded.circle`, district: sql`excluded.district`,
        cityId: sql`excluded.city_id`, stateId: sql`excluded.state_id`, latitude: sql`excluded.latitude`, longitude: sql`excluded.longitude`,
        sourceUrl: sql`excluded.source_url`, fetchedAt: sql`excluded.fetched_at`, importRunId: sql`excluded.import_run_id`,
      },
    });
    done += c.length;
    if (done % 20000 < 1000) console.log(`[geo] pincodes ${done}/${pinRows.length}`);
  }
  stats.pincodes = pinRows.length;
  stats.distinctPincodes = new Set(pinRows.map((p) => p.pincode)).size;

  // ---- Delhi localities (areas) from post-office names ---------------------------------------
  if (!flag("no-areas") && stateId.has("DELHI")) {
    const pins = await db.select({ id: T.pincodes.id, pincode: T.pincodes.pincode, office: T.pincodes.officeName, cityId: T.pincodes.cityId }).from(T.pincodes).where(eq(T.pincodes.stateId, stateId.get("DELHI") as string));
    const areaRows = new Map<string, typeof T.areas.$inferInsert>();
    for (const p of pins) {
      if (!p.cityId) continue;
      const name = p.office.replace(/\s+(B\.?O|S\.?O|H\.?O|G\.?P\.?O)\.?$/i, "").trim();
      const slug = slugify(name);
      if (!slug) continue;
      const k = `${p.cityId}|${slug}`;
      if (!areaRows.has(k)) areaRows.set(k, { cityId: p.cityId, slug, name, pincodeId: p.id, sortOrder: 100, ...meta });
    }
    for (const c of chunk([...areaRows.values()], 500)) await db.insert(T.areas).values(c).onConflictDoNothing({ target: [T.areas.cityId, T.areas.slug] });
    stats.delhiAreas = areaRows.size;
  }

  // ---- link colleges -------------------------------------------------------------------------
  const link = await linkCollegesToGeo();
  stats.collegesLinked = link.linked;
  stats.collegePincodesMatched = link.pincodes;
  stats.collegeCitiesUnmatched = link.unmatched;
  await run.finish(stats, "success");
  return stats;
}

if (require.main === module) {
  loadEnv();
  importGeo()
    .then(async (s) => { console.log("[geo] done", JSON.stringify(s)); const { closeDb } = await import("../src/server/db/client"); await closeDb(); })
    .catch((e) => { console.error("[geo] failed:", e instanceof Error ? e.stack : e); process.exit(1); });
}
