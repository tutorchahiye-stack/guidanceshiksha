import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, forbidden, notFound, route } from "../../../_lib/deps";
import { roles, rolePermissions } from "@/server/db/schema";
import { ACTIONS, FEATURES, type Action, type Feature } from "@/server/db/enums";
import { db } from "@/server/db";

/** Replace a role's permissions (Super Admin only; the super_admin role itself is fixed). Takes effect on the next request. */
export const PUT = route(
  { auth: "admin", permission: { feature: "users", action: "edit" }, params: z.object({ key: z.string().max(40) }), body: z.object({ permissions: z.array(z.string().max(40)).max(200) }) },
  async ({ params, body, admin, ip, requestId }) => {
    if (!admin.isSuperAdmin) throw forbidden("Only a Super Admin can edit the permission matrix");
    if (params.key === "super_admin") throw badRequest("Super Admin always has every permission");
    const [role] = await db.select().from(roles).where(eq(roles.key, params.key)).limit(1);
    if (!role) throw notFound("Unknown role");
    const wanted = new Set<string>();
    for (const p of body.permissions) {
      const [f, a] = p.split(":");
      if (!(FEATURES as readonly string[]).includes(f) || !(ACTIONS as readonly string[]).includes(a)) throw badRequest(`Invalid permission "${p}"`);
      wanted.add(p);
    }
    const before = await db.select({ feature: rolePermissions.feature, action: rolePermissions.action }).from(rolePermissions).where(eq(rolePermissions.roleId, role.id));
    await db.transaction(async (tx) => {
      await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, role.id));
      if (wanted.size) await tx.insert(rolePermissions).values([...wanted].map((p) => { const [f, a] = p.split(":"); return { roleId: role.id, feature: f as Feature, action: a as Action }; }));
    });
    await audit({ admin, ip, requestId }, { action: "role.permissions", entity: "role", entityId: role.key, before: before.map((b) => `${b.feature}:${b.action}`).sort(), after: [...wanted].sort() });
    return { key: role.key, permissions: [...wanted].sort() };
  },
);
