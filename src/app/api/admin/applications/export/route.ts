/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { audit, csvResponse, listQuery, route, searchAny, toCsv, where } from "../../_lib/deps";
import { qDate, qs, siteKeyMap } from "../../_lib/util";
import { applications, students } from "@/server/db/schema";
import { db } from "@/server/db";

/** CSV of applications for the current filters (status, date range, search, site scope). */
export const GET = route({ auth: "admin", permission: { feature: "applications", action: "export" }, query: listQuery.catchall(z.any()) }, async ({ query, sites, admin, ip, requestId }) => {
  const k = query as any;
  const w = where(
    inArray(applications.siteId, sites), isNull(applications.deletedAt),
    searchAny([applications.applicationNo, students.name, students.mobile, students.email], k.q),
    qs(k.status) ? eq(applications.status, qs(k.status) as any) : undefined,
    qDate(k.from) ? gte(applications.createdAt, qDate(k.from)!) : undefined,
    qDate(k.to, true) ? lte(applications.createdAt, qDate(k.to, true)!) : undefined,
  );
  const rows = await db.select({
    a: applications, name: students.name, mobile: students.mobile, email: students.email,
    paid: sql<number>`coalesce((select sum(p.amount_paise) from payments p where p.application_id = ${applications.id} and p.status = 'paid'), 0)::int`,
    invoiceNo: sql<string | null>`(select p.raw->'invoice'->>'no' from payments p where p.application_id = ${applications.id} and p.status = 'paid' order by p.paid_at limit 1)`,
  }).from(applications).innerJoin(students, eq(students.id, applications.studentId)).where(w).orderBy(applications.createdAt).limit(20000);
  const keys = await siteKeyMap();
  const csv = toCsv(rows, [
    { header: "Application no", value: (r) => r.a.applicationNo }, { header: "Site", value: (r) => keys.get(r.a.siteId) }, { header: "Status", value: (r) => r.a.status },
    { header: "Name", value: (r) => r.name }, { header: "Mobile", value: (r) => r.mobile }, { header: "Email", value: (r) => r.email },
    { header: "Course", value: (r) => (r.a.courseChoices ?? [])[0] }, { header: "Institution", value: (r) => (r.a.collegeChoices ?? [])[0] },
    { header: "Step", value: (r) => r.a.currentStep }, { header: "Submitted at", value: (r) => r.a.submittedAt }, { header: "Fee paid (INR)", value: (r) => (r.paid / 100).toFixed(2) },
    { header: "Invoice no", value: (r) => r.invoiceNo }, { header: "Created", value: (r) => r.a.createdAt },
  ]);
  await audit({ admin, ip, requestId }, { action: "application.export", entity: "application", after: { rows: rows.length, status: k.status } });
  return csvResponse(`applications-${new Date().toISOString().slice(0, 10)}.csv`, csv);
});
