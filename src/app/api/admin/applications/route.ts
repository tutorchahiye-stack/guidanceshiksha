/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { listQuery, orderBy, pageMeta, pageWindow, paged, route, searchAny, where } from "../_lib/deps";
import { qDate, qs, siteKeyMap } from "../_lib/util";
import { applications, students } from "@/server/db/schema";
import { count, db } from "@/server/db";

const q = listQuery.catchall(z.any());

/** Applications for the pipeline (meta.statusCounts per status) and the table. */
export const GET = route({ auth: "admin", permission: { feature: "applications", action: "view" }, query: q }, async ({ query, sites }) => {
  const k = query as any;
  const base = where(
    inArray(applications.siteId, sites), isNull(applications.deletedAt),
    searchAny([applications.applicationNo, students.name, students.mobile, students.email], k.q),
    qs(k.assignedTo) ? eq(applications.assignedTo, qs(k.assignedTo)!) : undefined,
    qDate(k.from) ? gte(applications.createdAt, qDate(k.from)!) : undefined,
    qDate(k.to, true) ? lte(applications.createdAt, qDate(k.to, true)!) : undefined,
  );
  const w = where(base, qs(k.status) ? eq(applications.status, qs(k.status) as any) : undefined);
  const join = eq(students.id, applications.studentId);
  const [{ n }] = await db.select({ n: count() }).from(applications).innerJoin(students, join).where(w);
  const statusCounts = await db.select({ status: applications.status, n: count() }).from(applications).innerJoin(students, join).where(base).groupBy(applications.status);
  const rows = await db.select({
    id: applications.id, siteId: applications.siteId, applicationNo: applications.applicationNo, status: applications.status, currentStep: applications.currentStep,
    class10Status: applications.class10Status, class12Status: applications.class12Status, courseChoices: applications.courseChoices, collegeChoices: applications.collegeChoices,
    submittedAt: applications.submittedAt, createdAt: applications.createdAt, updatedAt: applications.updatedAt, assignedTo: applications.assignedTo,
    studentId: students.id, studentName: students.name, studentMobile: students.mobile, studentEmail: students.email,
    docsTotal: sql<number>`(select count(*)::int from application_documents d where d.application_id = ${applications.id} and d.deleted_at is null)`,
    docsVerified: sql<number>`(select count(*)::int from application_documents d where d.application_id = ${applications.id} and d.deleted_at is null and d.status = 'verified')`,
  }).from(applications).innerJoin(students, join).where(w)
    .orderBy(orderBy({ updatedAt: applications.updatedAt, createdAt: applications.createdAt, applicationNo: applications.applicationNo, status: applications.status, studentName: students.name }, k.sort, k.order, applications.updatedAt))
    .limit(pageWindow(k).limit).offset(pageWindow(k).offset);
  const keys = await siteKeyMap();
  return paged(rows.map((r) => ({ ...r, siteKey: keys.get(r.siteId) ?? null })), { ...pageMeta(k, n), statusCounts: Object.fromEntries(statusCounts.map((s) => [s.status, s.n])) });
});
