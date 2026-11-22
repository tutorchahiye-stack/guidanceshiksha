/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, gte, lte } from "drizzle-orm";
import { orderBy, pageMeta, pageWindow, paged, route, searchAny } from "../../_lib/deps";
import { leadListQuery, openDraftWhere } from "../../_lib/leads";
import { qDate, qs, siteKeyMap } from "../../_lib/util";
import { count, db } from "@/server/db";
import { leadDrafts } from "@/server/db/schema";

const SORTS = { updatedAt: leadDrafts.updatedAt, createdAt: leadDrafts.createdAt, name: leadDrafts.name, mobile: leadDrafts.mobile, formKey: leadDrafts.formKey } as const;

/** Incomplete (never submitted) forms: who, what they typed, how much, where they stopped, where they came from. */
export const GET = route({ auth: "admin", permission: { feature: "leads", action: "view" }, query: leadListQuery }, async ({ query, sites }) => {
  const q = query as any;
  const w = and(
    openDraftWhere(sites),
    searchAny([leadDrafts.name, leadDrafts.mobile, leadDrafts.email, leadDrafts.formKey], q.q),
    qs(q.formKey) ? eq(leadDrafts.formKey, qs(q.formKey)!) : undefined,
    qDate(q.from) ? gte(leadDrafts.updatedAt, qDate(q.from)!) : undefined,
    qDate(q.to, true) ? lte(leadDrafts.updatedAt, qDate(q.to, true)!) : undefined,
  );
  const [{ n }] = await db.select({ n: count() }).from(leadDrafts).where(w);
  const rows = await db.select().from(leadDrafts).where(w).orderBy(orderBy(SORTS, q.sort, q.order, leadDrafts.updatedAt)).limit(pageWindow(q).limit).offset(pageWindow(q).offset);
  const keys = await siteKeyMap();
  const forms = (await db.selectDistinct({ v: leadDrafts.formKey }).from(leadDrafts).where(openDraftWhere(sites)).limit(40)).map((r) => r.v);
  return paged(rows.map((d) => ({
    id: d.id, siteKey: keys.get(d.siteId) ?? null, formKey: d.formKey, name: d.name, mobile: d.mobile, email: d.email, lastStep: d.lastStep, fields: d.fields,
    filled: Object.values(d.fields).filter((v) => v !== "" && v != null).length, utm: d.utm, utmSource: d.utm?.utm_source ?? null, utmMedium: d.utm?.utm_medium ?? null,
    utmCampaign: d.utm?.utm_campaign ?? null, pageUrl: d.pageUrl, referrer: d.referrer, createdAt: d.createdAt, updatedAt: d.updatedAt,
  })), { ...pageMeta(q, n), facets: { forms } });
});
