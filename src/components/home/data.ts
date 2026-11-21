import type { NoticeItem, SiteKey } from "@/sites/types";
import { getAllColleges } from "@/server/content/directory";
import { getNotices } from "@/server/content/notices";

/**
 * Adapters between the content loaders (src/server/content: DB first, static fallback) and the small shapes the
 * home sections need. Both never throw.
 */
export type CollegeGroup = "ipu" | "ncr-private" | "deemed";
export type HomeCollege = {
  name: string;
  shortName?: string;
  href: string;
  group?: CollegeGroup;
  city?: string;
  tag?: string;
  courses?: string[];
};

/** All colleges mapped to the small shape the home sections need. */
export async function loadColleges(): Promise<HomeCollege[]> {
  try {
    return (await getAllColleges()).map((c) => ({
      name: c.name || c.shortName || "College",
      shortName: c.shortName || undefined,
      href: `/colleges/${c.slug}`,
      group: c.category,
      city: c.city || undefined,
      tag: c.type,
      courses: c.programmes,
    }));
  } catch {
    return [];
  }
}

export type LiveNotice = NoticeItem & { source?: string; pinned?: boolean };

/** Latest notices: DB notices (pinned first) merged with live IPU/NTA. Returns [] on failure so per-tab fallbacks are used. */
export async function loadNotices(siteKey: SiteKey, limit = 40): Promise<LiveNotice[]> {
  try {
    const list = await getNotices(siteKey, limit);
    return list.map((n) => ({ title: n.title, date: n.date, href: n.url, source: n.source, pinned: n.pinned }));
  } catch {
    return [];
  }
}
