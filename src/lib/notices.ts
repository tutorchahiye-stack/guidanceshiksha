import type { SiteKey } from "@/sites/types";

export type NoticeSource = "IPU" | "NTA" | "Guidance" | "JEE Scholarship" | "CUET Scholarship";
export type NoticeCategory = "Admission" | "Examination" | "Counselling" | "General" | "Update";

export type Notice = {
  id: string;
  title: string;
  date: string; // ISO yyyy-mm-dd
  source: NoticeSource;
  url: string;
  category: NoticeCategory;
};

const IPU_BASE = "https://www.ipu.ac.in";
const IPU_ADMISSION_NOTICES = `${IPU_BASE}/adm2026/adm2026notices.php`;

/** Curated fallback, used when the live fetch fails or returns nothing. */
export const STATIC_OFFICIAL_NOTICES: Notice[] = [
  { id: "ipu-cuet-btech-2026", title: "GGSIPU notification on acceptance of CUET scores for B.Tech admission", date: "2026-01-24", source: "IPU", url: IPU_BASE, category: "Admission" },
  { id: "ipu-admissions-portal", title: "GGSIPU admission notices and counselling schedules", date: "2026-01-01", source: "IPU", url: IPU_ADMISSION_NOTICES, category: "Counselling" },
  { id: "nta-cuet-ug", title: "NTA: CUET (UG) official notices and information bulletin", date: "2026-01-01", source: "NTA", url: "https://cuet.nta.nic.in", category: "Examination" },
  { id: "nta-notices", title: "NTA: latest public notices", date: "2026-01-01", source: "NTA", url: "https://nta.ac.in", category: "General" },
];

/** Guidance updates (own notices). Dates are editorial; edit here as needed. */
export const OWN_NOTICES: Notice[] = [
  { id: "own-counselling-help", title: "Free admission counselling for Delhi-NCR colleges is open; call or WhatsApp us to book a slot", date: "2026-11-01", source: "Guidance", url: "/contact", category: "Update" },
  { id: "own-cuet-btech", title: "Read our summary: GGSIPU and CUET for B.Tech admissions", date: "2026-01-26", source: "Guidance", url: "/news/ggsipu-cuet-for-btech-what-students-should-know", category: "Update" },
  { id: "own-colleges", title: "Updated list of IPU-affiliated and NCR private colleges is now available", date: "2026-10-12", source: "Guidance", url: "/colleges", category: "Update" },
];

function toIso(dmy: string): string | null {
  const m = dmy.match(/(\d{1,2})[-./](\d{1,2})[-./](\d{4})/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function clean(s: string) {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function categorise(t: string): NoticeCategory {
  const s = t.toLowerCase();
  if (/counsell|round|allot|seat|schedule/.test(s)) return "Counselling";
  if (/exam|result|datesheet|date sheet/.test(s)) return "Examination";
  if (/admission|score|brochure|programme|ph\.d|pet/.test(s)) return "Admission";
  return "General";
}

/** Parse rows of the form <tr><td><a href="x.pdf">Title</a></td><td>dd-mm-yyyy</td></tr>. Never throws. */
export function parseIpuNotices(html: string): Notice[] {
  const out: Notice[] = [];
  try {
    const rows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) ?? [];
    for (const row of rows) {
      const a = row.match(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
      if (!a) continue;
      const date = toIso(clean(row.replace(a[0], "")));
      const title = clean(a[2]);
      if (!date || title.length < 8) continue;
      let url = a[1].trim();
      try {
        url = new URL(url, IPU_ADMISSION_NOTICES).toString();
      } catch {
        continue;
      }
      out.push({ id: `ipu-${url.split("/").pop()}`, title: title.length > 220 ? title.slice(0, 217) + "..." : title, date, source: "IPU", url, category: categorise(title) });
      if (out.length >= 30) break;
    }
  } catch {
    /* ignore */
  }
  return out;
}

export async function fetchIpuNotices(): Promise<Notice[]> {
  try {
    const res = await fetch(IPU_ADMISSION_NOTICES, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; GuidanceNoticeBot/1.0)", accept: "text/html" },
    });
    if (!res.ok) return [];
    return parseIpuNotices(await res.text());
  } catch {
    return [];
  }
}

type NtaTarget = { url: string; fallback: Notice[] };

/** Curated fallback NTA notices per scholarship site (used when the live fetch fails). */
const NTA_TARGETS: Record<"jee" | "cuet", NtaTarget> = {
  jee: {
    url: "https://jeemain.nta.nic.in",
    fallback: [
      { id: "nta-jeemain", title: "NTA: JEE (Main) official notices, information bulletin and public notices", date: "2026-01-01", source: "NTA", url: "https://jeemain.nta.nic.in", category: "Examination" },
      { id: "nta-notices", title: "NTA: latest public notices", date: "2026-01-01", source: "NTA", url: "https://nta.ac.in", category: "General" },
    ],
  },
  cuet: {
    url: "https://cuet.nta.nic.in",
    fallback: [
      { id: "nta-cuet-ug", title: "NTA: CUET (UG) official notices and information bulletin", date: "2026-01-01", source: "NTA", url: "https://cuet.nta.nic.in", category: "Examination" },
      { id: "nta-notices", title: "NTA: latest public notices", date: "2026-01-01", source: "NTA", url: "https://nta.ac.in", category: "General" },
    ],
  },
};

/** Defensive parse of NTA-style pages: anchors followed (within a short window) by a dd-mm-yyyy date. Never throws. */
export function parseNtaNotices(html: string, base: string): Notice[] {
  const out: Notice[] = [];
  const seen = new Set<string>();
  try {
    const re = /<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>([\s\S]{0,240})/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) && out.length < 20) {
      const title = clean(m[2]);
      if (title.length < 12 || /^(home|skip|login|contact|read more)/i.test(title)) continue;
      const date = toIso(clean(m[3]).slice(0, 40)) ?? toIso(title);
      if (!date) continue;
      let url: string;
      try { url = new URL(m[1].trim(), base).toString(); } catch { continue; }
      if (seen.has(url)) continue;
      seen.add(url);
      out.push({ id: `nta-${out.length}-${url.split("/").pop()}`, title: title.length > 220 ? title.slice(0, 217) + "..." : title, date, source: "NTA", url, category: categorise(title) });
    }
  } catch {
    /* ignore */
  }
  return out;
}

export async function fetchNtaNotices(key: "jee" | "cuet"): Promise<Notice[]> {
  try {
    const t = NTA_TARGETS[key];
    const res = await fetch(t.url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; GuidanceNoticeBot/1.0)", accept: "text/html" },
    });
    if (!res.ok) return [];
    return parseNtaNotices(await res.text(), t.url);
  } catch {
    return [];
  }
}

export type NoticeGroups = { official: Notice[]; own: Notice[]; live: boolean; ipu: Notice[]; nta: Notice[]; ntaLive: boolean };

const byDate = (a: Notice, b: Notice) => b.date.localeCompare(a.date);

/**
 * Grouped notices. `official` = IPU + NTA (existing contract). `ipu` / `nta` are the separate groups.
 * siteKey: jee/cuet use their own NTA source (JEE Main / CUET-UG); guidance keeps the curated NTA items.
 */
export async function getNoticeGroups(ownExtra: Notice[] = [], siteKey?: SiteKey): Promise<NoticeGroups> {
  const scholar = siteKey === "jee" || siteKey === "cuet" ? siteKey : null;
  const [liveIpu, liveNta] = await Promise.all([fetchIpuNotices(), scholar ? fetchNtaNotices(scholar) : Promise.resolve<Notice[]>([])]);
  const ipu = (liveIpu.length ? liveIpu : STATIC_OFFICIAL_NOTICES.filter((n) => n.source === "IPU")).sort(byDate);
  const nta = scholar
    ? (liveNta.length ? [...liveNta, ...NTA_TARGETS[scholar].fallback.filter((f) => !liveNta.some((l) => l.url === f.url))] : NTA_TARGETS[scholar].fallback).sort(byDate)
    : STATIC_OFFICIAL_NOTICES.filter((n) => n.source === "NTA");
  const own = [...OWN_NOTICES.filter((n) => !scholar || n.source !== "Guidance" || n.id === "own-counselling-help"), ...ownExtra].sort(byDate);
  return { official: [...ipu, ...nta].sort(byDate), own, live: liveIpu.length > 0, ipu, nta, ntaLive: liveNta.length > 0 };
}

/** Merged list (official IPU/NTA + own), newest first. Never throws. siteKey optional. */
export async function getNotices(limit?: number, siteKey?: SiteKey): Promise<Notice[]> {
  try {
    const { official, own } = await getNoticeGroups([], siteKey);
    const all = [...official, ...own].sort(byDate);
    return typeof limit === "number" ? all.slice(0, limit) : all;
  } catch {
    const all = [...STATIC_OFFICIAL_NOTICES, ...OWN_NOTICES].sort(byDate);
    return typeof limit === "number" ? all.slice(0, limit) : all;
  }
}
