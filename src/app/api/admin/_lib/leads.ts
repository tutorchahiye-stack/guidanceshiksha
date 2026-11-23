/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, gte, inArray, isNull, lte, ne, notExists, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { badRequest, listQuery, searchAny, where } from "./deps";
import { adminUsers, leadDrafts, leads, userSiteRoles } from "@/server/db/schema";
import { LEAD_STATUSES } from "@/server/db/enums";
import { db } from "@/server/db";
import { qDate, qs, siteCond } from "./util";

export const leadListQuery = listQuery.catchall(z.any());

/**
 * Follow-up date: the latest note carrying `meta.followUpAt` (ISO string, or null when cleared). Kept in lead_notes so the schema stays untouched.
 * Usable in select / where / order by.
 */
export const FOLLOW_UP_AT = sql<string | null>`(select (n.meta->>'followUpAt')::timestamptz from lead_notes n where n.lead_id = ${leads.id} and jsonb_exists(n.meta, 'followUpAt') order by n.created_at desc limit 1)`;

/** WHERE for the lead list + export (same filters). */
export function leadWhere(q: Record<string, unknown> & { q?: string }, sites: string[], adminUserId: string): SQL | undefined {
  const assigned = qs(q.assignedTo);
  return where(
    siteCond(leads.siteId, sites),
    isNull(leads.deletedAt),
    searchAny([leads.name, leads.mobile, leads.email, leads.city], q.q) /* message is deliberately not searched: an unindexed OR column forces a sequential scan */,
    qs(q.status) ? eq(leads.status, qs(q.status) as any) : undefined,
    qs(q.source) ? eq(leads.source, qs(q.source)!) : undefined,
    qs(q.course) ? eq(leads.course, qs(q.course)!) : undefined,
    qs(q.city) ? eq(leads.city, qs(q.city)!) : undefined,
    qs(q.utmSource) ? eq(leads.utmSource, qs(q.utmSource)!) : undefined,
    qs(q.utmMedium) ? eq(leads.utmMedium, qs(q.utmMedium)!) : undefined,
    qs(q.utmCampaign) ? eq(leads.utmCampaign, qs(q.utmCampaign)!) : undefined,
    // tabs: "duplicates" shows only duplicates, "complete" hides them (status "incomplete" = promoted drafts stay visible)
    qs(q.tab) === "duplicates" ? eq(leads.status, "duplicate") : qs(q.tab) === "complete" && !qs(q.status) ? ne(leads.status, "duplicate") : undefined,
    qs(q.followUp) === "due" ? sql`${FOLLOW_UP_AT} <= now()` : qs(q.followUp) === "set" ? sql`${FOLLOW_UP_AT} is not null` : undefined,
    assigned === "me" ? eq(leads.assignedTo, adminUserId) : assigned === "unassigned" ? isNull(leads.assignedTo) : assigned ? eq(leads.assignedTo, assigned) : undefined,
    qDate(q.from) ? gte(leads.createdAt, qDate(q.from)!) : undefined,
    qDate(q.to, true) ? lte(leads.createdAt, qDate(q.to, true)!) : undefined,
  );
}

export const LEAD_SORTS = { followUpAt: FOLLOW_UP_AT as never, utmSource: leads.utmSource, createdAt: leads.createdAt, name: leads.name, status: leads.status, source: leads.source, course: leads.course, city: leads.city, mobile: leads.mobile } as const;

export const leadStatusSchema = z.enum(LEAD_STATUSES);

/** An assignee must be an active admin with access to the lead's site (or a super admin). */
export async function assertAssignable(userId: string, siteId: string): Promise<{ id: string; name: string }> {
  const [u] = await db.select({ id: adminUsers.id, name: adminUsers.name, sa: adminUsers.isSuperAdmin, status: adminUsers.status, deletedAt: adminUsers.deletedAt })
    .from(adminUsers).where(eq(adminUsers.id, userId)).limit(1);
  if (!u || u.deletedAt || u.status !== "active") throw badRequest("Unknown or inactive assignee");
  if (!u.sa) {
    const [r] = await db.select({ n: sql<number>`1` }).from(userSiteRoles).where(and(eq(userSiteRoles.userId, userId), eq(userSiteRoles.siteId, siteId))).limit(1);
    if (!r) throw badRequest("That user has no access to this lead's site");
  }
  return { id: u.id, name: u.name };
}

/** Open drafts = never submitted and no lead exists for the same mobile on that site (the lead wins, the draft is just history). */
export const openDraftWhere = (sites: string[]): SQL | undefined => and(
  inArray(leadDrafts.siteId, sites),
  isNull(leadDrafts.convertedLeadId),
  notExists(db.select({ x: sql`1` }).from(leads).where(and(eq(leads.siteId, leadDrafts.siteId), eq(leads.mobile, leadDrafts.mobile), isNull(leads.deletedAt)))),
);
