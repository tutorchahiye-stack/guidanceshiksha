/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { route } from "../../_lib/deps";
import { FOLLOW_UP_AT, leadListQuery, openDraftWhere } from "../../_lib/leads";
import { count, db } from "@/server/db";
import { leadDrafts, leads } from "@/server/db/schema";

/** Tab badges: complete leads, incomplete drafts, duplicates, follow-ups due now. Scoped to the permitted (or selected) sites. */
export const GET = route({ auth: "admin", permission: { feature: "leads", action: "view" }, query: leadListQuery }, async ({ sites }) => {
  const live = and(inArray(leads.siteId, sites), isNull(leads.deletedAt));
  const [complete] = await db.select({ n: count() }).from(leads).where(and(live, sql`${leads.status} <> 'duplicate'`));
  const [dups] = await db.select({ n: count() }).from(leads).where(and(live, eq(leads.status, "duplicate")));
  const [due] = await db.select({ n: count() }).from(leads).where(and(live, sql`${leads.status} not in ('converted','not_interested','invalid','duplicate')`, sql`${FOLLOW_UP_AT} <= now()`));
  const [inc] = await db.select({ n: count() }).from(leadDrafts).where(openDraftWhere(sites));
  return { complete: complete.n, incomplete: inc.n, duplicates: dups.n, followUpsDue: due.n };
});
