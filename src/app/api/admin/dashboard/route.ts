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
export const GET = route({ auth: "admin" }, async ({ sites, site, admin }) => {
  const allowed = (f: "leads" | "students" | "applications" | "payments") => {
    const ok = scopeSites(admin, f, "view");
    return sites.filter((s) => ok.includes(s));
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
    const [cur] = await db.select({ n: count() }).from(leads).where(and(base, gte(leads.createdAt, since)));
    const [prev] = await db.select({ n: count() }).from(leads).where(and(base, gte(leads.createdAt, prevSince), lt(leads.createdAt, since)));
    const [today] = await db.select({ n: count() }).from(leads).where(and(base, gte(leads.createdAt, start)));
    const trend = await db.select({ d: day(leads.createdAt), n: count() }).from(leads).where(and(base, gte(leads.createdAt, since))).groupBy(day(leads.createdAt));
    const bySite = await db.select({ siteId: leads.siteId, n: count() }).from(leads).where(and(base, gte(leads.createdAt, since))).groupBy(leads.siteId);
    for (const r of bySite) bump(r.siteId, "Leads", r.n);
    const byStatus = await db.select({ status: leads.status, n: count() }).from(leads).where(and(inArray(leads.siteId, L), isNull(leads.deletedAt))).groupBy(leads.status);
    const sources = await db.select({ v: leads.source, n: count() }).from(leads).where(and(base, gte(leads.createdAt, since))).groupBy(leads.source).orderBy(desc(count())).limit(8);
    const utmSrc = sql<string>`coalesce(nullif(${leads.utm}->>'utm_source', ''), '(none)')`;
    const utm = await db.select({ v: utmSrc, n: count() }).from(leads).where(and(base, gte(leads.createdAt, since))).groupBy(utmSrc).orderBy(desc(count())).limit(8);
    const campaign = sql<string>`${leads.utm}->>'utm_campaign'`;
    const campaigns = await db.select({ v: campaign, n: count() }).from(leads).where(and(base, gte(leads.createdAt, since), sql`${campaign} is not null and ${campaign} <> ''`)).groupBy(campaign).orderBy(desc(count())).limit(8);
    const latest = await db.select({ id: leads.id, siteId: leads.siteId, name: leads.name, mobile: leads.mobile, course: leads.course, city: leads.city, source: leads.source, status: leads.status, createdAt: leads.createdAt })
      .from(leads).where(and(inArray(leads.siteId, L), isNull(leads.deletedAt))).orderBy(desc(leads.createdAt)).limit(6);
    out.leads = { value: cur.n, prev: prev.n, today: today.n, byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s.n])) };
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
    out.payments = { paise: cur.paise, count: cur.n, prevPaise: prev.paise };
  }

  const order = ["Leads", "Registrations", "Applications", "Verified", "Paid", "Admitted"];
  out.funnel = Object.fromEntries(Object.entries(funnel).map(([k, v]) => [k, order.filter((s) => s in v).map((s) => ({ stage: s, count: v[s] }))]));
  const leadN = out.leads?.value ?? 0, regN = out.signups?.value ?? 0;
  out.conversion = { leadToRegistration: leadN ? Math.round((regN / leadN) * 100) : null, registrationToPaid: out.applications && regN ? Math.round(((out.payments?.count ?? 0) / Math.max(1, regN)) * 100) : null };
  return out;
});
