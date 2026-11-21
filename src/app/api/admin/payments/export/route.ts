/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import { audit, csvResponse, orderBy, route, toCsv } from "../../_lib/deps";
import { PAY_SORTS, payListQuery, payWhere } from "../../_lib/payments";
import { siteKeyMap } from "../../_lib/util";
import { applications, payments, students } from "@/server/db/schema";
import { db } from "@/server/db";

export const GET = route({ auth: "admin", permission: { feature: "payments", action: "export" }, query: payListQuery }, async ({ query, sites, admin, ip, requestId }) => {
  const k = query as any;
  const rows = await db.select({ p: payments, name: students.name, mobile: students.mobile, appNo: applications.applicationNo }).from(payments)
    .leftJoin(students, eq(students.id, payments.studentId)).leftJoin(applications, eq(applications.id, payments.applicationId))
    .where(payWhere(k, sites)).orderBy(orderBy(PAY_SORTS, k.sort, k.order, payments.createdAt)).limit(20000);
  const keys = await siteKeyMap();
  const csv = toCsv(rows, [
    { header: "Payment ID", value: (r) => r.p.id }, { header: "Site", value: (r) => keys.get(r.p.siteId) }, { header: "Receipt no", value: (r) => r.p.receiptNo },
    { header: "Student", value: (r) => r.name }, { header: "Mobile", value: (r) => r.mobile }, { header: "Application", value: (r) => r.appNo },
    { header: "Purpose", value: (r) => r.p.purpose }, { header: "Amount (INR)", value: (r) => (r.p.amountPaise / 100).toFixed(2) }, { header: "Status", value: (r) => r.p.status },
    { header: "Gateway", value: (r) => r.p.gateway }, { header: "Order", value: (r) => r.p.orderId }, { header: "Txn", value: (r) => r.p.txnId },
    { header: "Paid at", value: (r) => r.p.paidAt }, { header: "Created", value: (r) => r.p.createdAt },
  ]);
  await audit({ admin, ip, requestId }, { action: "payment.export", entity: "payment", after: { rows: rows.length, status: k.status, from: k.from, to: k.to } });
  return csvResponse(`payments-${new Date().toISOString().slice(0, 10)}.csv`, csv);
});
