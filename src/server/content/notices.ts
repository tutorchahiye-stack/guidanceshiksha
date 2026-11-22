/**
 * Notices: DB notices (admin-managed, pinned first) merged with the live IPU / NTA fetch from src/lib/notices.ts.
 * When the DB has no notices (or is unreachable) the previous static + live behaviour is returned unchanged.
 */
import { and, desc, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { notices } from "../db/schema";
import type { SiteKey } from "../db/enums";
import { getNoticeGroups as libGroups, STATIC_OFFICIAL_NOTICES, type Notice, type NoticeCategory, type NoticeGroups, type NoticeSource } from "@/lib/notices";
import { cached } from "./cache";
import { siteTag } from "./tags";
import { forSite, isoDate, siteIdOf } from "./scope";

export type PublicNotice = Notice & { pinned?: boolean; summary?: string };
export type PublicNoticeGroups = Omit<NoticeGroups, "official" | "own" | "ipu" | "nta"> & { official: PublicNotice[]; own: PublicNotice[]; ipu: PublicNotice[]; nta: PublicNotice[] };

const STATIC_IDS = new Set(STATIC_OFFICIAL_NOTICES.map((n) => n.id));
const byDate = (a: PublicNotice, b: PublicNotice) => b.date.localeCompare(a.date);
/** Pinned first, then newest first. */
export const pinnedFirst = (a: PublicNotice, b: PublicNotice) => Number(!!b.pinned) - Number(!!a.pinned) || byDate(a, b);

async function loadDbNotices(key: SiteKey): Promise<PublicNotice[] | null> {
  const id = await siteIdOf(key);
  const rows = await db.select().from(notices).where(and(forSite(notices.siteId, id), isNull(notices.deletedAt))).orderBy(desc(notices.publishedAt));
  if (!rows.length) return null;
  const now = Date.now();
  return rows.filter((r) => r.status === "published" && r.publishedAt.getTime() <= now).map((r) => ({
    id: r.externalId ?? r.id, title: r.title, date: isoDate(r.publishedAt), source: r.source as NoticeSource, url: r.url, category: r.category as NoticeCategory, pinned: r.pinned || undefined, summary: r.summary || undefined,
  }));
}

const dbNotices = (key: SiteKey): Promise<PublicNotice[] | null> =>
  cached(["notices-db", key], () => loadDbNotices(key), { tags: [siteTag(key, "notices")] }).catch((e) => {
    console.warn("[content:notices] database unavailable, using static/live notices:", e instanceof Error ? e.message : e);
    return null;
  });

/** The (slow, remote) IPU/NTA fetch, cached for an hour. Own/static items are filtered out later when the DB owns them. */
const liveGroups = (key: SiteKey, extra: Notice[]): Promise<NoticeGroups> =>
  cached(["notices-live", key, extra.map((e) => e.id).join(",")], () => libGroups(extra, key), { tags: [siteTag(key, "notices")], revalidate: 3600 }).catch(() => libGroups(extra, key));

function mergeUnique(primary: PublicNotice[], secondary: PublicNotice[]): PublicNotice[] {
  const seen = new Set(primary.flatMap((n) => [n.url, n.id]));
  return [...primary, ...secondary.filter((n) => !seen.has(n.url) && !seen.has(n.id))];
}

/**
 * Grouped notices for the /notices page. `extra` = static per-site items (e.g. scholarship "dates TBA") shown when the
 * DB does not already contain them.
 */
export async function getNoticeGroups(key: SiteKey, extra: Notice[] = []): Promise<PublicNoticeGroups> {
  const [lib, db_] = await Promise.all([liveGroups(key, extra), dbNotices(key)]);
  if (!db_) return lib; // DB empty/unreachable: exactly the old behaviour
  const scholar = key !== "guidance";
  const mine = db_.filter((n) => !(scholar && n.source === "NTA" && STATIC_IDS.has(n.id))); // lib supplies site-specific NTA items
  const ipuLive = lib.live ? lib.ipu : [];
  const ntaLive = lib.ntaLive ? lib.nta : [];
  const fromDb = (s: string) => mine.filter((n) => n.source === s);
  const ipu = mergeUnique(fromDb("IPU"), ipuLive).sort(pinnedFirst);
  const nta = mergeUnique(fromDb("NTA"), scholar ? lib.nta : ntaLive).sort(pinnedFirst);
  const own = mergeUnique(mine.filter((n) => n.source !== "IPU" && n.source !== "NTA"), extra).sort(pinnedFirst);
  return { official: [...ipu, ...nta].sort(pinnedFirst), own, live: lib.live, ipu, nta, ntaLive: lib.ntaLive };
}

/** Merged flat list (pinned first, then newest) for home tabs and the public JSON endpoint. Never throws. */
export async function getNotices(key: SiteKey, limit?: number): Promise<PublicNotice[]> {
  try {
    const g = await getNoticeGroups(key);
    const all = mergeUnique([...g.own, ...g.official], []).sort(pinnedFirst);
    return typeof limit === "number" ? all.slice(0, limit) : all;
  } catch {
    const all = [...STATIC_OFFICIAL_NOTICES].sort(byDate);
    return typeof limit === "number" ? all.slice(0, limit) : all;
  }
}
