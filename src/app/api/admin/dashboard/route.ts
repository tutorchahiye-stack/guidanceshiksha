/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { route } from "../_lib/deps";
import { siteKeyMap } from "../_lib/util";
import { applications, leads, payments, studentSiteProfiles } from "@/server/db/schema";
import { count, db } from "@/server/db";
import { scopeSites } from "@/server/rbac";

const DAY = 86400_000;
const day = (col: any) => sql<string>`to_char(${col} at time zone 'UTC', 'YYYY-MM-DD')`;

/** Dashboard aggregates (last 30 days vs the 30 before) per the admin's sites; each block only for features the admin may view. */
const cache = new Map<string, { at: number; v: any }>();
export const GET = route({ auth: "admin" }, async (ctx) => {
  const { sites, site, admin } = ctx;
  const ck = `${(admin as any).id ?? (admin as any).user?.id ?? ""}|${site?.key ?? "all"}|${sites.join(",")}`;
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < 15_000) return hit.v;
  const v = await build(ctx as any);
  cache.set(ck, { at: Date.now(), v });
  if (cache.size > 200) cache.clear();
  return v;
});

async function build({ sites, site, admin }: any) {
  const allowed = (f: "leads" | "students" | "applications" | "payments") => {
    const ok = scopeSites(admin, f, "view");
    return (sites as string[]).filter((s) => (ok as string[]).includes(s));
  };
  const L = allowed("leads"), S = allowed("students"), A = allowed("applications"), P = allowed("payments");
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const since = new Date(start.getTime() - 29 * DAY);
  const prevSince = new Date(since.getTime() - 30 * DAY);
  const keys = await siteKeyMap();
  const dates = Array.from({ length: 30 }, (_, i) => new Date(since.getTime() + i * DAY).toISOString().slice(0, 10));
  const fill = (rows: { d: string; n: number }[]) => dates.map((d) => rows.find((r) => r.d === d)?.n ?? 0);

  const out: any = { siteKey: site?.key ?? "all", days: 30, dates, visible: { leads: !!L.length, students: !!S.length, applications: !!A.length, payments: !!P.length } };
  const funnel: Record<string, Record<string, number>> = {};
  const bump = (siteId: string, stage: string, n: number) => { const k = keys.get(siteId) ?? siteId; ((funnel[k] ??= {})[stage] = (funnel[k][stage] ?? 0) + n); };

  if (L.length) {
    const base = and(inArray(leads.siteId, L), isNull(leads.deletedAt), isNull(leads.duplicateOf));
    const since7 = new Date(start.getTime() - 6 * DAY);
    const w30 = and(base, gte(leads.createdAt, since));
    const utmSrc = sql<string>`coalesce(nullif(${leads.utm}->>'utm_source', ''), '(none)')`;
    const campaign = sql<string>`${leads.utm}->>'utm_campaign'`;
    const top = (col: any) => db.select({ v: col, n: count() }).from(leads).where(and(w30, sql`${col} is not null and ${col} <> ''`)).groupBy(col).orderBy(desc(count())).limit(5);
    const [[cur], [prev], [today], [d7], [conv], trend, bySite, byStatus, sources, utm, campaigns, courses, cities, latest] = await Promise.all([
      db.select({ n: count() }).from(leads).where(w30),
      db.select({ n: count() }).from(leads).where(and(base, gte(leads.createdAt, prevSince), lt(leads.createdAt, since))),
      db.select({ n: count() }).from(leads).where(and(base, gte(leads.createdAt, start))),
      db.select({ n: count() }).from(leads).where(and(base, gte(leads.createdAt, since7))),
      db.select({ n: count() }).from(leads).where(and(w30, eq(leads.status, "converted"))),
      db.select({ d: day(leads.createdAt), n: count() }).from(leads).where(w30).groupBy(day(leads.createdAt)),
      db.select({ siteId: leads.siteId, n: count() }).from(leads).where(w30).groupBy(leads.siteId),
      db.select({ status: leads.status, n: count() }).from(leads).where(and(w30)).groupBy(leads.status),
      db.select({ v: leads.source, n: count() }).from(leads).where(w30).groupBy(leads.source).orderBy(desc(count())).limit(8),
      db.select({ v: utmSrc, n: count() }).from(leads).where(w30).groupBy(utmSrc).orderBy(desc(count())).limit(8),
      db.select({ v: campaign, n: count() }).from(leads).where(and(w30, sql`${campaign} is not null and ${campaign} <> ''`)).groupBy(campaign).orderBy(desc(count())).limit(8),
      top(leads.course), top(leads.city),
      db.select({ id: leads.id, siteId: leads.siteId, name: leads.name, mobile: leads.mobile, course: leads.course, city: leads.city, source: leads.source, status: leads.status, createdAt: leads.createdAt })
        .from(leads).where(and(inArray(leads.siteId, L), isNull(leads.deletedAt))).orderBy(desc(leads.createdAt)).limit(6),
    ]);
    for (const r of bySite) bump(r.siteId, "Leads", r.n);
    out.leadsBySite = bySite.map((r) => ({ label: keys.get(r.siteId) ?? r.siteId, value: r.n })).sort((x, y) => y.value - x.value);
    out.topCourses = courses.map((r: any) => ({ label: r.v, value: r.n }));
    out.topCities = cities.map((r: any) => ({ label: r.v, value: r.n }));
    out.leads = { value: cur.n, prev: prev.n, today: today.n, last7: d7.n, converted: conv.n, byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s.n])) };
    out.trend = { ...(out.trend ?? {}), leads: fill(trend as any) };
    out.sources = sources.map((s) => ({ label: s.v || "unknown", value: s.n }));
    out.utm = utm.map((s) => ({ label: s.v, value: s.n }));
    out.campaigns = campaigns.map((s) => ({ label: s.v, value: s.n }));
    out.latestLeads = latest.map((l) => ({ ...l, siteKey: keys.get(l.siteId) ?? null }));
  }

  if (S.length) {
    const base = inArray(studentSiteProfiles.siteId, S);
    const [cur] = await db.select({ n: count() }).from(studentSiteProfiles).where(and(base, gte(studentSiteProfiles.registeredAt, since)));
    const [prev] = await db.select({ n: count() }).from(studentSiteProfiles).where(and(base, gte(studentSiteProfiles.registeredAt, prevSince), lt(studentSiteProfiles.registeredAt, since)));
    const trend = await db.select({ d: day(studentSiteProfiles.registeredAt), n: count() }).from(studentSiteProfiles).where(and(base, gte(studentSiteProfiles.registeredAt, since))).groupBy(day(studentSiteProfiles.registeredAt));
    const bySite = await db.select({ siteId: studentSiteProfiles.siteId, n: count() }).from(studentSiteProfiles).where(and(base, gte(studentSiteProfiles.registeredAt, since))).groupBy(studentSiteProfiles.siteId);
    for (const r of bySite) bump(r.siteId, "Registrations", r.n);
    out.signups = { value: cur.n, prev: prev.n };
    out.trend = { ...(out.trend ?? {}), signups: fill(trend as any) };
  }

  if (A.length) {
    const base = and(inArray(applications.siteId, A), isNull(applications.deletedAt));
    const byStatus = await db.select({ siteId: applications.siteId, status: applications.status, n: count() }).from(applications).where(base).groupBy(applications.siteId, applications.status);
    const total: Record<string, number> = {};
    for (const r of byStatus) {
      total[r.status] = (total[r.status] ?? 0) + r.n;
      bump(r.siteId, "Applications", r.n);
      if (["verified", "payment_done", "admitted"].includes(r.status)) bump(r.siteId, "Verified", r.n);
      if (["payment_done", "admitted"].includes(r.status)) bump(r.siteId, "Paid", r.n);
      if (r.status === "admitted") bump(r.siteId, "Admitted", r.n);
    }
    const [recent] = await db.select({ n: count() }).from(applications).where(and(base, gte(applications.createdAt, since)));
    out.applications = { value: Object.values(total).reduce((a, b) => a + b, 0), recent: recent.n, byStatus: total };
  }

  if (P.length) {
    const paid = (from: Date, to?: Date) => db.select({ paise: sql<number>`coalesce(sum(${payments.amountPaise}), 0)::int`, n: count() }).from(payments)
      .where(and(inArray(payments.siteId, P), eq(payments.status, "paid"), gte(payments.paidAt, from), to ? lt(payments.paidAt, to) : undefined));
    const [cur] = await paid(since);
    const [prev] = await paid(prevSince, since);
    const recent = await db.select({ id: payments.id, siteId: payments.siteId, amountPaise: payments.amountPaise, status: payments.status, receiptNo: payments.receiptNo, paidAt: payments.paidAt, createdAt: payments.createdAt })
      .from(payments).where(and(inArray(payments.siteId, P), eq(payments.status, "paid"))).orderBy(desc(payments.paidAt)).limit(5);
    out.payments = { paise: cur.paise, count: cur.n, prevPaise: prev.paise, recent: recent.map((p) => ({ ...p, siteKey: keys.get(p.siteId) ?? null })) };
  }

  const order = ["Leads", "Registrations", "Applications", "Verified", "Paid", "Admitted"];
  out.funnel = Object.fromEntries(Object.entries(funnel).map(([k, v]) => [k, order.filter((s) => s in v).map((s) => ({ stage: s, count: v[s] }))]));
  const leadN = out.leads?.value ?? 0, regN = out.signups?.value ?? 0;
  out.conversion = { leadToRegistration: leadN ? Math.round((regN / leadN) * 100) : null, registrationToPaid: out.applications && regN ? Math.round(((out.payments?.count ?? 0) / Math.max(1, regN)) * 100) : null };
  return out;
}
