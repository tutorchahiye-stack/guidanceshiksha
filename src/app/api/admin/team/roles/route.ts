import { asc, eq } from "drizzle-orm";
import { route } from "../../_lib/deps";
import { roles, rolePermissions } from "@/server/db/schema";
import { ACTIONS, FEATURES } from "@/server/db/enums";
import { db } from "@/server/db";

/** Roles with their permission matrix (the DB is the source of truth at runtime). */
export const GET = route({ auth: "admin", permission: { feature: "users", action: "view" } }, async () => {
  const rows = await db.select({ r: roles, feature: rolePermissions.feature, action: rolePermissions.action }).from(roles).leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id)).orderBy(asc(roles.createdAt), asc(roles.key));
  const map = new Map<string, { key: string; label: string; description: string | null; isSystem: boolean; permissions: string[] }>();
  for (const x of rows) {
    const e = map.get(x.r.key) ?? { key: x.r.key, label: x.r.label, description: x.r.description, isSystem: x.r.isSystem, permissions: [] };
    if (x.feature) e.permissions.push(`${x.feature}:${x.action}`);
    map.set(x.r.key, e);
  }
  return { roles: [...map.values()], features: FEATURES, actions: ACTIONS };
});
