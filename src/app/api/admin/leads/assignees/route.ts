import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import { route } from "../../_lib/deps";
import { adminUsers, userSiteRoles } from "@/server/db/schema";
import { db } from "@/server/db";

/** Active admins who can be assigned leads/applications on the admin's sites (id + name only). */
export const GET = route({ auth: "admin", permission: { feature: "leads", action: "view" } }, async ({ sites }) => {
  const rows = await db.select({ id: adminUsers.id, name: adminUsers.name }).from(adminUsers).where(and(
    isNull(adminUsers.deletedAt), eq(adminUsers.status, "active"),
    or(eq(adminUsers.isSuperAdmin, true), inArray(adminUsers.id, db.select({ id: userSiteRoles.userId }).from(userSiteRoles).where(inArray(userSiteRoles.siteId, sites)))),
  )).orderBy(asc(adminUsers.name));
  return rows;
});
