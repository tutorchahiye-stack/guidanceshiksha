import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, forbidden, notFound, route } from "../../../_lib/deps";
import { assertRowAccess, idParams } from "../../../_lib/util";
import { applications, students } from "@/server/db/schema";
import { APPLICATION_STATUSES, APPLICATION_STATUS_LABEL } from "@/server/db/enums";
import { db } from "@/server/db";
import { changeApplicationStatus } from "@/server/services/applications";
import { getEmailProvider } from "@/server/providers/email";

/** Move an application through the workflow (validated transitions). Rejecting needs remarks. Optional e-mail to the student. */
export const POST = route(
  { auth: "admin", permission: { feature: "applications", action: "edit" }, params: idParams,
    body: z.object({ status: z.enum(APPLICATION_STATUSES), remarks: z.string().trim().max(2000).optional(), force: z.boolean().optional(), notify: z.boolean().optional() }) },
  async ({ params, body, sites, admin, ip, requestId }) => {
    const [cur] = await db.select().from(applications).where(eq(applications.id, params.id)).limit(1);
    if (!cur || cur.deletedAt || !sites.includes(cur.siteId)) throw notFound("Application not found");
    await assertRowAccess(admin, cur.siteId, "applications", "edit");
    if (body.force && !admin.isSuperAdmin) throw forbidden("Only a Super Admin can skip the workflow");
    if (body.status === "rejected" && !body.remarks) throw badRequest("Add a remark explaining the rejection");
    const { before, after } = await changeApplicationStatus(params.id, body.status, { force: body.force, remarks: body.remarks });
    await audit({ admin, ip, requestId }, { action: "application.status", entity: "application", entityId: before.id, siteId: before.siteId, before: { status: before.status }, after: { status: after.status, remarks: body.remarks, forced: !!body.force } });
    let emailed = false;
    if (body.notify) {
      const [st] = await db.select({ email: students.email, name: students.name }).from(students).where(eq(students.id, after.studentId)).limit(1);
      if (st?.email) {
        const label = APPLICATION_STATUS_LABEL[after.status];
        const note = body.remarks ? `\n\nRemarks: ${body.remarks}` : "";
        await getEmailProvider().send({ to: st.email, subject: `Application ${after.applicationNo}: ${label}`, text: `Hello ${st.name},\n\nYour application ${after.applicationNo} is now "${label}".${note}\n\nThank you.` })
          .then(() => { emailed = true; }).catch((e) => console.error("[application status email]", e instanceof Error ? e.message : e));
      }
    }
    return { ...after, emailed };
  },
);
