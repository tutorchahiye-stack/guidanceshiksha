import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, notFound, route } from "../../../../_lib/deps";
import { assertRowAccess } from "../../../../_lib/util";
import { applicationDocuments, applications, students } from "@/server/db/schema";
import { DOCUMENT_STATUSES } from "@/server/db/enums";
import { db } from "@/server/db";
import { getStorageProvider, type Bucket } from "@/server/providers/storage";
import { env } from "@/server/env";
import { getEmailProvider } from "@/server/providers/email";

const params = z.object({ id: z.string().max(64), docId: z.string().max(64) });

async function load(id: string, docId: string, sites: string[]) {
  const [d] = await db.select({ d: applicationDocuments, a: applications }).from(applicationDocuments).innerJoin(applications, eq(applications.id, applicationDocuments.applicationId))
    .where(and(eq(applicationDocuments.id, docId), eq(applications.id, id), isNull(applicationDocuments.deletedAt), isNull(applications.deletedAt))).limit(1);
  if (!d || !sites.includes(d.a.siteId)) throw notFound("Document not found");
  return d;
}

/** Short-lived signed URL to view/download a stored document (private bucket; never public). */
export const GET = route({ auth: "admin", permission: { feature: "applications", action: "view" }, params }, async ({ params: p, sites, admin, ip, requestId }) => {
  const { d, a } = await load(p.id, p.docId, sites);
  const bucket: Bucket = d.storageBucket === env.storagePublicBucket && d.storageBucket !== env.storageDocumentsBucket ? "public" : "documents";
  let url = await getStorageProvider().signedUrl(bucket, d.storageKey, 300);
  if (url.startsWith("/api/files/")) url = url.replace("/api/files/", "/api/admin/files/"); // local dev: served by the admin files route
  await audit({ admin, ip, requestId }, { action: "application.document_view", entity: "application_document", entityId: d.id, siteId: a.siteId });
  return { url, expiresInSec: 300, fileName: d.fileName, mimeType: d.mimeType };
});

/** Verify or reject one document. Rejecting needs a reason; `notify` e-mails the student. */
export const PATCH = route(
  { auth: "admin", permission: { feature: "applications", action: "edit" }, params, body: z.object({ status: z.enum(DOCUMENT_STATUSES), remarks: z.string().trim().max(1000).optional(), notify: z.boolean().optional() }) },
  async ({ params: p, body, sites, admin, ip, requestId }) => {
    const { d, a } = await load(p.id, p.docId, sites);
    await assertRowAccess(admin, a.siteId, "applications", "edit");
    if (body.status === "rejected" && !body.remarks) throw badRequest("Give a reason so the student can re-upload");
    const [after] = await db.update(applicationDocuments).set({
      status: body.status, remarks: body.status === "verified" ? null : body.remarks ?? null,
      verifiedBy: body.status === "pending" ? null : admin.userId, verifiedAt: body.status === "pending" ? null : new Date(),
    }).where(eq(applicationDocuments.id, d.id)).returning();
    await audit({ admin, ip, requestId }, { action: `application.document_${body.status}`, entity: "application_document", entityId: d.id, siteId: a.siteId, before: { status: d.status }, after: { status: after.status, remarks: after.remarks, type: d.type } });
    let emailed = false;
    if (body.notify && body.status === "rejected") {
      const [st] = await db.select({ email: students.email, name: students.name }).from(students).where(eq(students.id, a.studentId)).limit(1);
      if (st?.email) {
        await getEmailProvider().send({ to: st.email, subject: `Action needed: ${d.type} document for ${a.applicationNo}`, text: `Hello ${st.name},\n\nYour "${d.type}" document for application ${a.applicationNo} could not be accepted.\nReason: ${body.remarks}\n\nPlease log in and upload it again.` })
          .then(() => { emailed = true; }).catch((e) => console.error("[document email]", e instanceof Error ? e.message : e));
      }
    }
    return { id: after.id, status: after.status, remarks: after.remarks, emailed };
  },
);
