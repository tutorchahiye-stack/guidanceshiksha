import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, forbidden, route } from "../../../_lib/deps";
import { accessInput, accessOf, assertCanManage, assertSelfSafe, loadUser, publicUser, resolveGrants } from "../../../_lib/team";
import { idParams } from "../../../_lib/util";
import { adminUsers, userSiteRoles } from "@/server/db/schema";
import { db } from "@/server/db";
import { can, scopeSites } from "@/server/rbac";

export const GET = route({ auth: "admin", permission: { feature: "users", action: "view" }, params: idParams }, async ({ params, admin }) => {
  const u = await loadUser(params.id);
  await assertCanManage(admin, u, "view");
  return { ...publicUser(u), access: (await accessOf([u.id])).get(u.id) ?? [] , canEdit: can(admin, "all", "users", "edit") };
});

const body = z.object({ name: z.string().trim().min(2).max(120).optional(), status: z.enum(["active", "disabled"]).optional(), isSuperAdmin: z.boolean().optional(), access: accessInput.optional() });

export const PATCH = route({ auth: "admin", permission: { feature: "users", action: "edit" }, params: idParams, body }, async ({ params, body: b, admin, ip, requestId }) => {
  const u = await loadUser(params.id);
  await assertCanManage(admin, u, "edit");
  if (u.isSuperAdmin && !admin.isSuperAdmin) throw forbidden("Only a Super Admin can change a Super Admin");
  if (b.isSuperAdmin !== undefined && b.isSuperAdmin !== u.isSuperAdmin) {
    if (!admin.isSuperAdmin) throw forbidden("Only a Super Admin can change Super Admin status");
    assertSelfSafe(admin, u.id, "remove Super Admin from");
  }
  if (b.status === "disabled") assertSelfSafe(admin, u.id, "disable");
  const beforeAccess = (await accessOf([u.id])).get(u.id) ?? [];
  const set: Record<string, unknown> = {};
  if (b.name !== undefined) set.name = b.name;
  if (b.status !== undefined) set.status = b.status;
  if (b.isSuperAdmin !== undefined) set.isSuperAdmin = b.isSuperAdmin;
  let revoke = b.status === "disabled" || (b.isSuperAdmin === false && u.isSuperAdmin);
  const grants = b.access ? await resolveGrants(admin, b.access, "edit") : null;
  if (b.access && !(b.isSuperAdmin ?? u.isSuperAdmin) && !b.access.length) throw badRequest("Give the user a role on at least one site");
  await db.transaction(async (tx) => {
    if (Object.keys(set).length) await tx.update(adminUsers).set(set).where(eq(adminUsers.id, u.id));
    if (grants) {
      // only touch sites the acting admin controls
      const mine = scopeSites(admin, "users", "edit");
      const drop = beforeAccess.filter((a) => mine.includes(a.siteId)).map((a) => a.siteId);
      if (drop.length) await tx.delete(userSiteRoles).where(and(eq(userSiteRoles.userId, u.id), inArray(userSiteRoles.siteId, drop)));
      if (grants.length) await tx.insert(userSiteRoles).values(grants.map((g) => ({ userId: u.id, siteId: g.siteId, roleId: g.roleId })));
      revoke = true;
    }
    if (revoke) await tx.update(adminUsers).set({ tokenVersion: u.tokenVersion + 1 }).where(eq(adminUsers.id, u.id));
  });
  const after = await loadUser(u.id);
  const afterAccess = (await accessOf([u.id])).get(u.id) ?? [];
  await audit({ admin, ip, requestId }, {
    action: "user.update", entity: "admin_user", entityId: u.id,
    before: { name: u.name, status: u.status, isSuperAdmin: u.isSuperAdmin, access: beforeAccess.map((a) => `${a.siteKey}:${a.roleKey}`) },
    after: { name: after.name, status: after.status, isSuperAdmin: after.isSuperAdmin, access: afterAccess.map((a) => `${a.siteKey}:${a.roleKey}`) },
  });
  return { ...publicUser(after), access: afterAccess };
});

export const DELETE = route({ auth: "admin", permission: { feature: "users", action: "delete" }, params: idParams }, async ({ params, admin, ip, requestId }) => {
  const u = await loadUser(params.id);
  await assertCanManage(admin, u, "delete");
  assertSelfSafe(admin, u.id, "delete");
  if (u.isSuperAdmin && !admin.isSuperAdmin) throw forbidden("Only a Super Admin can delete a Super Admin");
  await db.update(adminUsers).set({ deletedAt: new Date(), status: "disabled", tokenVersion: u.tokenVersion + 1 }).where(eq(adminUsers.id, u.id));
  await audit({ admin, ip, requestId }, { action: "user.delete", entity: "admin_user", entityId: u.id, before: { email: u.email, name: u.name } });
  return { id: u.id, deleted: true };
});
