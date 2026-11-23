/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import { audit, csvResponse, orderBy, route, toCsv } from "../../_lib/deps";
import { siteKeyMap } from "../../_lib/util";
import { LEAD_SORTS, leadListQuery, leadWhere } from "../../_lib/leads";
import { adminUsers, leads } from "@/server/db/schema";
import { db } from "@/server/db";

/** CSV export of the current filters (needs leads:export). Capped at 20,000 rows. */
export const GET = route({ auth: "admin", permission: { feature: "leads", action: "export" }, query: leadListQuery, rateLimit: { key: "admin-export", limit: 30, windowSec: 600 } }, async ({ query, sites, admin, ip, requestId }) => {
  const q = query as any;
  const rows = await db.select({ l: leads, assignee: adminUsers.name }).from(leads).leftJoin(adminUsers, eq(adminUsers.id, leads.assignedTo))
    .where(leadWhere(q, sites, admin.userId)).orderBy(orderBy(LEAD_SORTS, q.sort, q.order, leads.createdAt)).limit(20000);
  const keys = await siteKeyMap();
  const csv = toCsv(rows, [
    { header: "ID", value: (r) => r.l.id }, { header: "Site", value: (r) => keys.get(r.l.siteId) }, { header: "Name", value: (r) => r.l.name },
    { header: "Mobile", value: (r) => r.l.mobile }, { header: "Email", value: (r) => r.l.email }, { header: "City", value: (r) => r.l.city },
    { header: "Course", value: (r) => r.l.course }, { header: "Source", value: (r) => r.l.source }, { header: "Status", value: (r) => r.l.status },
    { header: "Assigned to", value: (r) => r.assignee }, { header: "UTM source", value: (r) => r.l.utmSource ?? r.l.utm?.utm_source }, { header: "UTM medium", value: (r) => r.l.utmMedium ?? r.l.utm?.utm_medium }, { header: "UTM campaign", value: (r) => r.l.utmCampaign ?? r.l.utm?.utm_campaign },
    { header: "UTM term", value: (r) => r.l.utmTerm }, { header: "Referrer", value: (r) => r.l.referrer }, { header: "Landing page", value: (r) => r.l.utm?.landing_page }, { header: "Page URL", value: (r) => r.l.pageUrl },
    { header: "Message", value: (r) => r.l.message }, { header: "Created", value: (r) => r.l.createdAt },
  ]);
  await audit({ admin, ip, requestId }, { action: "lead.export", entity: "lead", after: { rows: rows.length, filters: { status: q.status, source: q.source, q: q.q, from: q.from, to: q.to } } });
  return csvResponse(`leads-${new Date().toISOString().slice(0, 10)}.csv`, csv);
});
