/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { listQuery, orderBy, pageMeta, pageWindow, paged, route, searchAny, where } from "../_lib/deps";
import { qs, siteKeyMap } from "../_lib/util";
import { applications, studentSiteProfiles, students } from "@/server/db/schema";
import { count, db } from "@/server/db";

const q = listQuery.catchall(z.any());
const city = sql<string | null>`${studentSiteProfiles.profile}->>'city'`;

/** Students who registered on at least one site the admin may view (one shared identity, per-site profile). */
export const GET = route({ auth: "admin", permission: { feature: "students", action: "view" }, query: q }, async ({ query, sites }) => {
  const k = query as any;
  const profileCond = and(inArray(studentSiteProfiles.siteId, sites), qs(k.city) ? sql`${city} = ${qs(k.city)}` : undefined, qs(k.course) ? sql`${studentSiteProfiles.profile}->>'course' = ${qs(k.course)}` : undefined);
  const w = where(
    isNull(students.deletedAt),
    inArray(students.id, db.select({ id: studentSiteProfiles.studentId }).from(studentSiteProfiles).where(profileCond)),
    searchAny([students.name, students.mobile, students.email], k.q),
    qs(k.status) ? eq(students.status, qs(k.status) as "active" | "blocked") : undefined,
  );
  const [{ n }] = await db.select({ n: count() }).from(students).where(w);
  const rows = await db.select({ id: students.id, name: students.name, mobile: students.mobile, email: students.email, status: students.status, mobileVerifiedAt: students.mobileVerifiedAt, emailVerifiedAt: students.emailVerifiedAt, lastLoginAt: students.lastLoginAt, createdAt: students.createdAt })
    .from(students).where(w)
    .orderBy(orderBy({ createdAt: students.createdAt, name: students.name, mobile: students.mobile, lastLoginAt: students.lastLoginAt }, k.sort, k.order, students.createdAt))
    .limit(pageWindow(k).limit).offset(pageWindow(k).offset);
  const ids = rows.map((r) => r.id);
  const keys = await siteKeyMap();
  const profiles = ids.length ? await db.select().from(studentSiteProfiles).where(and(inArray(studentSiteProfiles.studentId, ids), inArray(studentSiteProfiles.siteId, sites))) : [];
  const appCounts = ids.length ? await db.select({ studentId: applications.studentId, n: count() }).from(applications)
    .where(and(inArray(applications.studentId, ids), inArray(applications.siteId, sites), isNull(applications.deletedAt))).groupBy(applications.studentId) : [];
  const cities = (await db.selectDistinct({ v: city }).from(studentSiteProfiles).where(inArray(studentSiteProfiles.siteId, sites)).limit(80)).map((r) => r.v).filter(Boolean);
  return paged(rows.map((r) => {
    const ps = profiles.filter((p) => p.studentId === r.id);
    const first = (ps[0]?.profile ?? {}) as Record<string, unknown>;
    return { ...r, siteKeys: ps.map((p) => keys.get(p.siteId)).filter(Boolean), city: first.city ?? null, course: first.course ?? null, stream: first.stream ?? null, verified: !!r.mobileVerifiedAt, applications: appCounts.find((a) => a.studentId === r.id)?.n ?? 0 };
  }), { ...pageMeta(k, n), facets: { cities } });
});
