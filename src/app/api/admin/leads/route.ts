/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { audit, created, orderBy, pageMeta, pageWindow, paged, route } from "../_lib/deps";
import { resolveWriteSite, siteKeyMap } from "../_lib/util";
import { FOLLOW_UP_AT, LEAD_SORTS, leadListQuery, leadWhere } from "../_lib/leads";
import { adminUsers, leads } from "@/server/db/schema";
import { count, db } from "@/server/db";
import { createLead, sweepAbandonedDrafts } from "@/server/services/leads";

export const GET = route({ auth: "admin", permission: { feature: "leads", action: "view" }, query: leadListQuery }, async ({ query, sites, admin }) => {
  const q = query as any;
  const w = leadWhere(q, sites, admin.userId);
  const [{ n }] = await db.select({ n: count() }).from(leads).where(w);
  void sweepAbandonedDrafts().catch(() => undefined); // emits draft_abandoned outbox events (idempotent)
  const rows = await db.select({ lead: leads, assigneeName: adminUsers.name, followUpAt: FOLLOW_UP_AT }).from(leads)
    .leftJoin(adminUsers, eq(adminUsers.id, leads.assignedTo)).where(w)
    .orderBy(orderBy(LEAD_SORTS, q.sort, q.order, leads.createdAt)).limit(pageWindow(q).limit).offset(pageWindow(q).offset);
  const keys = await siteKeyMap();
  // filter dropdown values (scoped to the user's sites, ignoring the current filters)
  const base = and(inArray(leads.siteId, sites), isNull(leads.deletedAt));
  const distinct = async (col: any) => (await db.selectDistinct({ v: col }).from(leads).where(base).orderBy(asc(col)).limit(60)).map((r: any) => r.v).filter(Boolean);
  const facets = { sources: await distinct(leads.source), courses: await distinct(leads.course), cities: await distinct(leads.city), utmSources: await distinct(leads.utmSource), utmMediums: await distinct(leads.utmMedium), utmCampaigns: await distinct(leads.utmCampaign) };
  return paged(rows.map((r) => ({ ...r.lead, siteKey: keys.get(r.lead.siteId) ?? null, assigneeName: r.assigneeName ?? null, followUpAt: r.followUpAt ?? null, ip: undefined })), { ...pageMeta(q, n), facets });
});

const createBody = z.object({
  siteKey: z.string().max(32).optional(), name: z.string().trim().min(2).max(120), mobile: z.string().trim().min(8).max(20), email: z.string().trim().email().max(200).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(), course: z.string().trim().max(120).nullable().optional(), message: z.string().trim().max(2000).nullable().optional(),
  source: z.string().trim().max(40).optional(),
});

/** Manual lead entry (phone enquiry, walk-in...). Duplicate detection is the same as the public forms. */
export const POST = route({ auth: "admin", permission: { feature: "leads", action: "create" }, body: createBody }, async ({ body, admin, site, ip, requestId }) => {
  const w = await resolveWriteSite(admin, "leads", "create", body.siteKey ?? site?.key, false);
  const lead = await createLead({ siteId: w.id!, name: body.name, mobile: body.mobile, email: body.email, city: body.city, course: body.course, message: body.message, source: body.source ?? "phone", consent: true });
  await audit({ admin, ip, requestId }, { action: "lead.create", entity: "lead", entityId: lead.id, siteId: lead.siteId, after: { name: lead.name, status: lead.status, source: lead.source } });
  return created({ ...lead, siteKey: w.key, ip: undefined });
});

void sql;
