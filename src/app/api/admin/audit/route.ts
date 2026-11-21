/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import { z } from "zod";
import { listQuery, orderBy, pageMeta, pageWindow, paged, route, searchAny, where } from "../_lib/deps";
import { qDate, qs, siteKeyMap } from "../_lib/util";
import { auditLog } from "@/server/db/schema";
import { count, db } from "@/server/db";

const q = listQuery.catchall(z.any());

/** Activity log. Super admins see everything (incl. site-less auth events); others only rows of their sites. */
export const GET = route({ auth: "admin", permission: { feature: "audit", action: "view" }, query: q }, async ({ query, sites, site, admin }) => {
  const k = query as any;
  const action = qs(k.action);
  const w = where(
    admin.isSuperAdmin && !site ? undefined : inArray(auditLog.siteId, sites),
    searchAny([auditLog.action, auditLog.userEmail, auditLog.entity, auditLog.entityId], k.q),
    action ? or(eq(auditLog.action, action), ilike(auditLog.action, `${action.replace(/[%_\\]/g, "")}.%`)) : undefined,
    qs(k.entity) ? eq(auditLog.entity, qs(k.entity)!) : undefined,
    qs(k.user) ? ilike(auditLog.userEmail, `%${qs(k.user)!.replace(/[%_\\]/g, "")}%`) : undefined,
    qDate(k.from) ? gte(auditLog.at, qDate(k.from)!) : undefined,
    qDate(k.to, true) ? lte(auditLog.at, qDate(k.to, true)!) : undefined,
  );
  const [{ n }] = await db.select({ n: count() }).from(auditLog).where(w);
  const rows = await db.select().from(auditLog).where(w).orderBy(orderBy({ at: auditLog.at, action: auditLog.action, userEmail: auditLog.userEmail }, k.sort, k.order, auditLog.at)).limit(pageWindow(k).limit).offset(pageWindow(k).offset);
  const keys = await siteKeyMap();
  const entities = (await db.selectDistinct({ v: auditLog.entity }).from(auditLog).orderBy(asc(auditLog.entity)).limit(60)).map((r) => r.v).filter(Boolean);
  return paged(rows.map((r) => ({ ...r, siteKey: r.siteId ? keys.get(r.siteId) ?? null : null })), { ...pageMeta(k, n), facets: { entities } });
});

void and; void desc; void sql;
