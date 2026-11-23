/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq, sql } from "drizzle-orm";
import { orderBy, pageMeta, pageWindow, paged, route } from "../_lib/deps";
import { INVOICE_NO, PAY_SORTS, payListQuery, payWhere } from "../_lib/payments";
import { siteKeyMap } from "../_lib/util";
import { applications, payments, students } from "@/server/db/schema";
import { count, db } from "@/server/db";

/** Payments + meta.sums (paise per status over the filtered set, ignoring pagination). */
export const GET = route({ auth: "admin", permission: { feature: "payments", action: "view" }, query: payListQuery }, async ({ query, sites }) => {
  const k = query as any;
  const w = payWhere(k, sites);
  const from = (q: any) => q.leftJoin(students, eq(students.id, payments.studentId)).leftJoin(applications, eq(applications.id, payments.applicationId));
  const [{ n }] = await from(db.select({ n: count() }).from(payments)).where(w);
  const sums = await from(db.select({ status: payments.status, total: sql<number>`coalesce(sum(${payments.amountPaise}), 0)::int`, n: count() }).from(payments)).where(w).groupBy(payments.status);
  const rows = await from(db.select({
    id: payments.id, siteId: payments.siteId, orderId: payments.orderId, txnId: payments.txnId, gateway: payments.gateway, amountPaise: payments.amountPaise, status: payments.status,
    purpose: payments.purpose, receiptNo: payments.receiptNo, invoiceNo: INVOICE_NO, paidAt: payments.paidAt, createdAt: payments.createdAt, failureReason: payments.failureReason,
    applicationId: payments.applicationId, applicationNo: applications.applicationNo, studentName: students.name, studentMobile: students.mobile,
  }).from(payments)).where(w).orderBy(orderBy(PAY_SORTS, k.sort, k.order, payments.createdAt)).limit(pageWindow(k).limit).offset(pageWindow(k).offset);
  const keys = await siteKeyMap();
  return paged(rows.map((r: any) => ({ ...r, siteKey: keys.get(r.siteId) ?? null })), {
    ...pageMeta(k, n),
    sums: Object.fromEntries((sums as any[]).map((s) => [s.status, { paise: s.total, count: s.n }])),
  });
});
