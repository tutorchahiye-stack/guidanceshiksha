/**
 * Data-layer v2 loaders: geo masters, site-scoped catalog, countdowns, legal pages, YouTube playlists.
 * Same pattern as the rest of ./content: DB first (unstable_cache + tags), static fallback, never throws.
 */
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { areas, cities, countdowns, courses, departments, legalPages, pincodes, states } from "../db/schema";
import type { CatalogScope, CountdownPlacement } from "../db/schema";
import type { SiteKey } from "../db/enums";
import { DEPT_INFO } from "@/data/courses";
import { deptSlug } from "@/data/colleges";
import { getLegal, type LegalKind } from "@/data/legal";
import { GEO } from "@/components/portal/constants";
import { cached, orFallback } from "./cache";
import { globalTag, siteTag } from "./tags";
import { SITES_STATIC, forSite, iso, siteIdOf } from "./scope";
import { getSiteSettings } from "./settings";
import { defaultCatalogScope } from "./catalog-scope";

const slugOf = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ------------------------------------------------------------------------------------------------ geo
export type StateItem = { slug: string; name: string; code?: string; kind: "state" | "ut" };
export type CityItem = { slug: string; name: string; state: string; stateSlug: string; region: "delhi" | "ncr" | "other"; kind: "district" | "city"; parent?: string; aliases: string[] };
export type PincodeInfo = { pincode: string; state: string; district?: string; city?: string; offices: { name: string; type?: string; delivery?: string }[]; areas: string[] };

/** All active states / UTs (tag `global:geo`). */
export const getStates = (): Promise<StateItem[]> =>
  orFallback<StateItem[]>("states", () => cached(["states"], async () => {
    const rows = await db.select().from(states).where(and(isNull(states.deletedAt), eq(states.active, true))).orderBy(asc(states.name));
    return rows.length ? rows.map((r) => ({ slug: r.slug, name: r.name, code: r.code ?? undefined, kind: r.kind })) : null;
  }, { tags: [globalTag("geo")] }) as Promise<StateItem[] | null>,
  () => Object.keys(GEO).sort().map((n) => ({ slug: slugOf(n), name: n, kind: "state" as const })));

const STATIC_CITIES: CityItem[] = [
  ["Delhi", "Delhi", "delhi"], ["Noida", "Uttar Pradesh", "ncr"], ["Greater Noida", "Uttar Pradesh", "ncr"], ["Ghaziabad", "Uttar Pradesh", "ncr"], ["Meerut", "Uttar Pradesh", "ncr"],
  ["Gurugram", "Haryana", "ncr"], ["Faridabad", "Haryana", "ncr"], ["Sonipat", "Haryana", "ncr"], ["Jhajjar", "Haryana", "ncr"], ["Rewari", "Haryana", "ncr"],
].map(([name, state, region]) => ({ slug: slugOf(name), name, state, stateSlug: slugOf(state), region: region as CityItem["region"], kind: "city" as const, aliases: [] }));

/**
 * Active cities / districts. `region`: "delhi" | "ncr" | "delhi-ncr" (both) | "other" | omitted = all. `state` = state slug.
 * `kind` narrows to "city" or "district". Tag `global:geo`.
 */
export async function getCities(opts: { state?: string; region?: "delhi" | "ncr" | "delhi-ncr" | "other"; kind?: "district" | "city" } = {}): Promise<CityItem[]> {
  const all = await orFallback<CityItem[]>("cities", () => cached(["cities"], async () => {
    const rows = await db.select({ c: cities, s: states }).from(cities).innerJoin(states, eq(states.id, cities.stateId))
      .where(and(isNull(cities.deletedAt), eq(cities.active, true))).orderBy(asc(cities.sortOrder), asc(cities.name));
    if (!rows.length) return null;
    const nameById = new Map(rows.map((r) => [r.c.id, r.c.name]));
    return rows.map(({ c, s }): CityItem => ({ slug: c.slug, name: c.name, state: s.name, stateSlug: s.slug, region: c.region, kind: c.kind, parent: c.parentId ? nameById.get(c.parentId) : undefined, aliases: c.aliases }));
  }, { tags: [globalTag("geo")] }), () => STATIC_CITIES);
  return all.filter((c) =>
    (!opts.state || c.stateSlug === opts.state) &&
    (!opts.kind || c.kind === opts.kind) &&
    (!opts.region || (opts.region === "delhi-ncr" ? c.region !== "other" : c.region === opts.region)));
}

/** Post offices / localities for a 6-digit pincode, or null (unknown pincode, malformed input, DB unreachable). Tag `global:geo`. */
export async function getPincodeLookup(pincode: string): Promise<PincodeInfo | null> {
  const pin = pincode.trim();
  if (!/^[1-9]\d{5}$/.test(pin)) return null;
  return orFallback<PincodeInfo | null>("pincode", () => cached(["pincode", pin], async () => {
    const rows = await db.select({ p: pincodes, s: states, c: cities }).from(pincodes).innerJoin(states, eq(states.id, pincodes.stateId)).leftJoin(cities, eq(cities.id, pincodes.cityId)).where(eq(pincodes.pincode, pin));
    if (!rows.length) return { pincode: "", state: "", offices: [], areas: [] } as PincodeInfo; // cached "not found" marker (null would mean "use fallback")
    const ids = rows.map((r) => r.p.id);
    const ar = await db.select({ name: areas.name }).from(areas).where(inArray(areas.pincodeId, ids));
    return {
      pincode: pin, state: rows[0].s.name, district: rows[0].p.district ?? undefined, city: rows[0].c?.name,
      offices: rows.map((r) => ({ name: r.p.officeName, type: r.p.officeType ?? undefined, delivery: r.p.deliveryStatus ?? undefined })), areas: ar.map((a) => a.name),
    };
  }, { tags: [globalTag("geo")] }), () => null).then((r) => (r && r.pincode ? r : null));
}

// ------------------------------------------------------------------------------------------------ scoped catalog
export type CatalogCourse = { slug: string | null; name: string; shortName?: string; level: string; duration?: string; code?: string; stream?: string; department: string; departmentSlug: string };
export type CatalogDepartment = { slug: string; title: string; blurb: string; eligibility: string; icon?: string; exams: { label: string; slug: string }[]; courses: CatalogCourse[] };

async function loadCatalog(): Promise<CatalogDepartment[] | null> {
  const deps = await db.select().from(departments).where(and(isNull(departments.deletedAt), eq(departments.active, true))).orderBy(asc(departments.sortOrder), asc(departments.title));
  if (!deps.length) return null;
  const cs = await db.select().from(courses).where(and(isNull(courses.deletedAt), eq(courses.active, true))).orderBy(asc(courses.sortOrder), asc(courses.name));
  return deps.map((d) => ({
    slug: d.slug, title: d.title, blurb: d.blurb ?? "", eligibility: d.eligibility ?? "", icon: d.icon ?? undefined, exams: d.exams,
    courses: cs.filter((c) => c.departmentId === d.id).map((c): CatalogCourse => ({
      slug: c.slug, name: c.name, shortName: c.shortName ?? undefined, level: c.level, duration: c.durationText ?? undefined, code: c.ipuProgrammeCode ?? undefined, stream: c.stream ?? undefined,
      department: d.title, departmentSlug: d.slug,
    })),
  }));
}
const staticCatalog = (): CatalogDepartment[] => DEPT_INFO.map((d) => ({
  slug: deptSlug(d.dept), title: d.dept, blurb: d.blurb, eligibility: d.eligibility, exams: d.exams,
  courses: d.courses.map((c) => ({ slug: slugOf(c.name), name: c.name, level: c.level, department: d.dept, departmentSlug: deptSlug(d.dept) })),
}));

function applyScope(list: CatalogDepartment[], scope: CatalogScope): CatalogDepartment[] {
  const levels = new Set(scope.levels.map((l) => l.toLowerCase()));
  const only = new Set(scope.courseSlugs ?? []);
  return list
    .filter((d) => !scope.departments.length || scope.departments.includes(d.slug))
    .map((d) => ({ ...d, courses: d.courses.filter((c) => (!levels.size || levels.has(c.level.toLowerCase())) && (!only.size || (c.slug !== null && only.has(c.slug)))) }))
    .filter((d) => d.courses.length > 0);
}

/** Departments (with their courses) visible on `siteKey` per site_settings.catalog_scope. Tags `global:courses` + `site:<key>:settings`. */
export async function getDepartmentsScoped(siteKey: SiteKey): Promise<CatalogDepartment[]> {
  const [all, settings] = await Promise.all([
    orFallback<CatalogDepartment[]>("catalog", () => cached(["catalog"], loadCatalog, { tags: [globalTag("courses")] }), staticCatalog),
    getSiteSettings(siteKey),
  ]);
  return applyScope(all, settings.catalogScope ?? defaultCatalogScope(siteKey));
}
/** Flat list of the courses visible on `siteKey` (what dropdowns / filters / footer lists use). */
export async function getCoursesScoped(siteKey: SiteKey): Promise<CatalogCourse[]> {
  return (await getDepartmentsScoped(siteKey)).flatMap((d) => d.courses);
}

// ------------------------------------------------------------------------------------------------ countdowns
export type CountdownItem = {
  id?: string; label: string; subtitle?: string; targetAt: string; linkUrl?: string; ctaLabel?: string; placement: CountdownPlacement; pagePath?: string; priority: number; tone?: string;
};

async function loadCountdowns(key: SiteKey): Promise<(CountdownItem & { startsAt?: string; endsAt?: string; active: boolean })[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(countdowns).where(and(forSite(countdowns.siteId, id), isNull(countdowns.deletedAt))).orderBy(desc(countdowns.priority), asc(countdowns.targetAt));
  if (!rows.length) return null;
  return rows.map((r) => ({
    id: r.id, label: r.label, subtitle: r.subtitle ?? undefined, targetAt: r.targetAt.toISOString(), linkUrl: r.linkUrl ?? undefined, ctaLabel: r.ctaLabel ?? undefined, placement: r.placement,
    pagePath: r.pagePath ?? undefined, priority: r.priority, tone: r.tone ?? undefined, startsAt: iso(r.startsAt), endsAt: iso(r.endsAt), active: r.active,
  }));
}

/** Active countdowns for a site (optionally one placement), highest priority first, inside their start/end window. Tag `site:<key>:countdowns`. */
export async function getCountdowns(siteKey: SiteKey, placement?: CountdownPlacement): Promise<CountdownItem[]> {
  const rows = await orFallback("countdowns", () => cached(["countdowns", siteKey], () => loadCountdowns(siteKey), { tags: [siteTag(siteKey, "countdowns")] }), () => {
    const cd = SITES_STATIC[siteKey].home.countdown;
    return cd.date ? [{ label: cd.label, subtitle: cd.text, targetAt: new Date(cd.date).toISOString(), linkUrl: cd.cta.href, ctaLabel: cd.cta.label, placement: "home_strip" as CountdownPlacement, priority: 10, active: true }] : [];
  });
  const now = Date.now();
  return (rows as (CountdownItem & { startsAt?: string; endsAt?: string; active: boolean })[])
    .filter((r) => r.active && (!placement || r.placement === placement) && (!r.startsAt || Date.parse(r.startsAt) <= now) && (!r.endsAt || Date.parse(r.endsAt) >= now))
    .map(({ startsAt: _s, endsAt: _e, active: _a, ...rest }) => rest);
}

// ------------------------------------------------------------------------------------------------ legal pages
export type LegalPage = { slug: string; title: string; description?: string; sections: { h?: string; p?: string[]; list?: string[] }[]; version: number; updatedAt?: string };

/** Published legal page for the site (the site's own row wins over a shared one). Tag `site:<key>:legal`. */
export async function getLegalPage(siteKey: SiteKey, slug: string): Promise<LegalPage | null> {
  const fallback = (): LegalPage | null => {
    if (!["privacy-policy", "terms-and-conditions", "refund-policy", "disclaimer"].includes(slug)) return null;
    const d = getLegal(SITES_STATIC[siteKey], slug as LegalKind);
    return { slug, title: d.title, description: d.description, sections: d.sections, version: 1, updatedAt: undefined };
  };
  const row = await orFallback<LegalPage | null>("legal", () => cached(["legal", siteKey, slug], async () => {
    const id = await siteIdOf(siteKey);
    const rows = await db.select().from(legalPages).where(and(forSite(legalPages.siteId, id), eq(legalPages.slug, slug), eq(legalPages.published, true), isNull(legalPages.deletedAt)));
    const r = rows.find((x) => x.siteId === id) ?? rows[0];
    return r ? { slug: r.slug, title: r.title, description: r.description ?? undefined, sections: r.body, version: r.version, updatedAt: r.updatedAt.toISOString() } : null;
  }, { tags: [siteTag(siteKey, "legal")] }), fallback);
  return row;
}

// ------------------------------------------------------------------------------------------------ YouTube
export type YoutubeVideo = { id: string; title: string; url: string; thumbnail: string; publishedAt?: string; playlistId: string };
const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").trim();
const PLAYLIST_RE = /^[A-Za-z0-9_-]{10,64}$/;

/** Parse the public playlist Atom feed defensively (missing tags are skipped, never thrown). Exported for tests. */
export function parseYoutubeFeed(xml: string, playlistId: string): YoutubeVideo[] {
  const out: YoutubeVideo[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const id = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(e)?.[1]?.trim();
    const title = /<title>([\s\S]*?)<\/title>/.exec(e)?.[1];
    if (!id || !title || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) continue;
    out.push({
      id, title: decode(title), url: `https://www.youtube.com/watch?v=${id}`, playlistId,
      thumbnail: /<media:thumbnail[^>]*\burl="([^"]+)"/.exec(e)?.[1] ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      publishedAt: /<published>([^<]+)<\/published>/.exec(e)?.[1]?.trim(),
    });
  }
  return out;
}

/**
 * Latest videos of the site's configured playlists (site_settings.youtube_playlist_ids), newest first, de-duplicated.
 * Server-side fetch of https://www.youtube.com/feeds/videos.xml?playlist_id=ID, revalidated hourly. Any failure -> [].
 */
export async function getYoutubeVideos(siteKey: SiteKey, limit = 12): Promise<YoutubeVideo[]> {
  if (process.env.NEXT_PHASE === "phase-production-build" && !process.env.BUILD_USE_DB) return [];
  try {
    const ids = (await getSiteSettings(siteKey)).youtubePlaylistIds.filter((i) => PLAYLIST_RE.test(i));
    const lists = await Promise.all(ids.map(async (pl) => {
      try {
        const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(pl)}`, {
          next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000), headers: { accept: "application/atom+xml, application/xml, text/xml" },
        } as RequestInit);
        return res.ok ? parseYoutubeFeed(await res.text(), pl) : [];
      } catch { return []; }
    }));
    const seen = new Set<string>();
    return lists.flat().filter((v) => (seen.has(v.id) ? false : (seen.add(v.id), true)))
      .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")).slice(0, Math.max(1, limit));
  } catch { return []; }
}
