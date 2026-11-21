/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq, gte, inArray, lte, type SQL } from "drizzle-orm";
import { z } from "zod";
import { listQuery, searchAny, where } from "./deps";
import { applications, payments, students } from "@/server/db/schema";
import { qDate, qs } from "./util";

export const payListQuery = listQuery.catchall(z.any());
export const PAY_SORTS = { createdAt: payments.createdAt, amountPaise: payments.amountPaise, status: payments.status, paidAt: payments.paidAt, purpose: payments.purpose } as const;

export function payWhere(k: Record<string, unknown> & { q?: string }, sites: string[]): SQL | undefined {
  return where(
    inArray(payments.siteId, sites),
    searchAny([payments.orderId, payments.txnId, payments.receiptNo, students.name, students.mobile, applications.applicationNo], k.q),
    qs(k.status) ? eq(payments.status, qs(k.status) as any) : undefined,
    qs(k.purpose) ? eq(payments.purpose, qs(k.purpose)!) : undefined,
    qDate(k.from) ? gte(payments.createdAt, qDate(k.from)!) : undefined,
    qDate(k.to, true) ? lte(payments.createdAt, qDate(k.to, true)!) : undefined,
  );
}
