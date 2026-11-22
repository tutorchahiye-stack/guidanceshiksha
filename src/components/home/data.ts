import type { Countdown, SiteKey } from "@/sites/types";
import type { Notice } from "@/lib/notices";
import { deptSlug } from "@/data/colleges";
import { getAllColleges } from "@/server/content/directory";
import { getNoticeGroups } from "@/server/content/notices";
import { getCities, getDepartmentsScoped, getCountdowns, type CatalogDepartment } from "@/server/content/catalog";
import { getSiteSettings } from "@/server/content/settings";

/**
 * Adapters between the content loaders (src/server/content: DB first, static fallback) and the small shapes the
 * home sections need. All of them never throw.
 */
export type CollegeGroup = "ipu" | "ncr-private" | "deemed";
export type HomeCollege = { name: string; shortName?: string; href: string; group?: CollegeGroup; city?: string; tag?: string; courses?: string[] };

/** Colleges visible on `siteKey` (jee: engineering only, cuet: UG-relevant only; per site_settings.catalog_scope), mapped to the small shape the home sections need. */
export async function loadColleges(siteKey: SiteKey): Promise<HomeCollege[]> {
  try {
    const [all, settings] = await Promise.all([getAllColleges(), getSiteSettings(siteKey)]);
    const sc = settings.catalogScope;
    const deps = new Set(sc?.departments ?? []);
    const levels = new Set((sc?.levels ?? []).map((l) => l.toLowerCase()));
    return all
      .filter((c) => (!deps.size || c.departments.some((d) => deps.has(deptSlug(d)))) && (!levels.size || c.levels.some((l) => levels.has(l.toLowerCase()))))
      .map((c) => ({ name: c.name || c.shortName || "College", shortName: c.shortName || undefined, href: `/colleges/${c.slug}`, group: c.category, city: c.city || undefined, tag: c.type, courses: c.programmes }));
  } catch {
    return [];
  }
}

export type EnquiryOptions = { courseGroups: { label: string; items: string[] }[]; cities: string[] };

/** Course dropdown (all courses of the site grouped by department) and city dropdown (Delhi + NCR) for the enquiry forms. */
export async function loadEnquiryOptions(siteKey: SiteKey): Promise<EnquiryOptions> {
  try {
    const [deps, cities] = await Promise.all([getDepartmentsScoped(siteKey), getCities({ region: "delhi-ncr" })]);
    const seen = new Set<string>();
    const names = cities.map((c) => c.name).filter((n) => (seen.has(n) ? false : (seen.add(n), true)));
    return {
      courseGroups: deps.map((d) => ({ label: d.title, items: Array.from(new Set(d.courses.map((c) => c.name))) })).filter((g) => g.items.length),
      cities: names,
    };
  } catch {
    return { courseGroups: [], cities: [] };
  }
}

/** Departments with their top courses for the Popular Courses section. */
export async function loadDepartments(siteKey: SiteKey): Promise<CatalogDepartment[]> {
  try { return await getDepartmentsScoped(siteKey); } catch { return []; }
}

/** Highest-priority active home countdown (or none). */
export async function loadHomeCountdown(siteKey: SiteKey): Promise<Countdown | null> {
  try {
    const now = Date.now();
    const c = (await getCountdowns(siteKey, "home_strip")).find((x) => Date.parse(x.targetAt) > now);
    return c ? { label: c.label, subtitle: c.subtitle, targetAt: c.targetAt, href: c.linkUrl || "/registration", cta: c.ctaLabel || "Register Now" } : null;
  } catch {
    return null;
  }
}

/** Single head office / contact for all three sites (Guidance Shiksha's settings). */
export type HeadOffice = { phones: string[]; emails: string[]; whatsapp: string; label: string; address: string; hours: string; mapEmbedUrl?: string; mapUrl: string };
export async function loadHeadOffice(): Promise<HeadOffice> {
  const s = await getSiteSettings("guidance");
  const office = s.contact.offices[0];
  const address = s.address || office?.address || "Dwarka Sector 11, New Delhi";
  return {
    phones: s.contact.phones, emails: s.contact.emails, whatsapp: s.contact.whatsapp, label: office?.label || "Head office", address,
    hours: s.officeHours || s.contact.hours || "Mon to Sat, 10:00 AM to 7:00 PM",
    mapEmbedUrl: s.map.embedUrl, mapUrl: s.map.url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
  };
}

/* ------------------------------------------------------------------ notices */
export type NoticeTabData = { id: string; label: string; by: string; items: Notice[]; note?: string };

const SCHOLAR: Record<"jee" | "cuet", Notice[]> = {
  jee: [{ id: "jee-dates", title: "Registration dates, scholarship slabs and test date: To be announced on this website", date: "2026-11-01", source: "JEE Scholarship", url: "/registration", category: "Update" }],
  cuet: [{ id: "cuet-dates", title: "Registration dates, scholarship slabs and test date: To be announced on this website", date: "2026-11-01", source: "CUET Scholarship", url: "/registration", category: "Update" }],
};

/** Notice tabs (DB notices + live IPU/NTA fetch): IPU | <site> | NTA (jee/cuet only). Shared by the home page and /notices. */
export async function loadNoticeTabs(siteKey: SiteKey, siteName: string): Promise<NoticeTabData[]> {
  const scholar = siteKey !== "guidance";
  try {
    const g = await getNoticeGroups(siteKey, scholar ? SCHOLAR[siteKey as "jee" | "cuet"] : []);
    const tabs: NoticeTabData[] = [
      { id: "ipu", label: "IPU Notices", by: "GGSIPU (IPU)", items: g.ipu, note: `${g.live ? "Fetched from the official GGSIPU admission notices page." : "Key official links are shown."} Always confirm details on ipu.ac.in.` },
      { id: "guidance", label: scholar ? "Scholarship Updates" : "Guidance Notices", by: siteName, items: g.own, note: `News and announcements from ${siteName}.` },
    ];
    if (scholar) tabs.push({ id: "nta", label: "NTA Notices", by: "NTA", items: g.nta, note: "NTA notices are for the national exam; the scholarship test is separate." });
    return tabs;
  } catch {
    return [];
  }
}
