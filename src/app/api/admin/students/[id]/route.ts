import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { audit, notFound, route } from "../../_lib/deps";
import { idParams, siteKeyMap } from "../../_lib/util";
import { applicationDocuments, applications, payments, studentSiteProfiles, students } from "@/server/db/schema";
import { db } from "@/server/db";

async function load(id: string, sites: string[]) {
  const [s] = await db.select().from(students).where(and(eq(students.id, id), isNull(students.deletedAt))).limit(1);
  if (!s) throw notFound("Student not found");
  const profiles = await db.select().from(studentSiteProfiles).where(and(eq(studentSiteProfiles.studentId, id), inArray(studentSiteProfiles.siteId, sites)));
  if (!profiles.length) throw notFound("Student not found");
  return { s, profiles };
}
const safe = (s: typeof students.$inferSelect) => ({ id: s.id, name: s.name, mobile: s.mobile, email: s.email, status: s.status, mobileVerifiedAt: s.mobileVerifiedAt, emailVerifiedAt: s.emailVerifiedAt, lastLoginAt: s.lastLoginAt, createdAt: s.createdAt });

export const GET = route({ auth: "admin", permission: { feature: "students", action: "view" }, params: idParams }, async ({ params, sites }) => {
  const { s, profiles } = await load(params.id, sites);
  const keys = await siteKeyMap();
  const apps = await db.select({
    id: applications.id, siteId: applications.siteId, applicationNo: applications.applicationNo, status: applications.status, createdAt: applications.createdAt,
    docs: sql<number>`(select count(*)::int from application_documents d where d.application_id = ${applications.id} and d.deleted_at is null)`,
  }).from(applications).where(and(eq(applications.studentId, s.id), inArray(applications.siteId, sites), isNull(applications.deletedAt))).orderBy(desc(applications.createdAt));
  const pays = await db.select({ id: payments.id, siteId: payments.siteId, amountPaise: payments.amountPaise, status: payments.status, paidAt: payments.paidAt, receiptNo: payments.receiptNo })
    .from(payments).where(and(eq(payments.studentId, s.id), inArray(payments.siteId, sites))).orderBy(desc(payments.createdAt)).limit(20);
  return {
    ...safe(s),
    profiles: profiles.map((p) => ({ siteKey: keys.get(p.siteId), registeredAt: p.registeredAt, profile: p.profile })),
    applications: apps.map((a) => ({ ...a, siteKey: keys.get(a.siteId) })),
    payments: pays.map((p) => ({ ...p, siteKey: keys.get(p.siteId) })),
  };
});

export const PATCH = route(
  { auth: "admin", permission: { feature: "students", action: "edit" }, params: idParams, body: z.object({ name: z.string().trim().min(2).max(120).optional(), email: z.string().trim().email().max(200).nullable().optional(), status: z.enum(["active", "blocked"]).optional() }) },
  async ({ params, body, sites, admin, ip, requestId }) => {
    const { s } = await load(params.id, sites);
    const set: Record<string, unknown> = { ...body };
    if (body.email) set.email = body.email.toLowerCase();
    if (body.status === "blocked" && s.status !== "blocked") set.tokenVersion = s.tokenVersion + 1; // sign the student out everywhere
    const [after] = Object.keys(set).length ? await db.update(students).set(set).where(eq(students.id, s.id)).returning() : [s];
    await audit({ admin, ip, requestId }, { action: "student.update", entity: "student", entityId: s.id, before: { name: s.name, email: s.email, status: s.status }, after: { name: after.name, email: after.email, status: after.status } });
    return safe(after);
  },
);

export const DELETE = route({ auth: "admin", permission: { feature: "students", action: "delete" }, params: idParams }, async ({ params, sites, admin, ip, requestId }) => {
  const { s } = await load(params.id, sites);
  await db.update(students).set({ deletedAt: new Date(), tokenVersion: s.tokenVersion + 1 }).where(eq(students.id, s.id));
  await audit({ admin, ip, requestId }, { action: "student.delete", entity: "student", entityId: s.id, before: { name: s.name, mobile: s.mobile } });
  return { id: s.id, deleted: true };
});

void applicationDocuments;
