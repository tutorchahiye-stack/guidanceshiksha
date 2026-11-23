import { trustedOrigin } from "@/server/auth/csrf";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, conflict, created, forbidden, listQuery, orderBy, pageMeta, pageWindow, paged, route, searchAny, where } from "../../_lib/deps";
import { accessInput, accessOf, publicUser, resolveGrants, sendSetupLink } from "../../_lib/team";
import { qs } from "../../_lib/util";
import { adminUsers, userSiteRoles } from "@/server/db/schema";
import { count, db } from "@/server/db";
import { hashPassword, passwordProblem, randomToken } from "@/server/auth/password";

const q = listQuery.catchall(z.any());

export const GET = route({ auth: "admin", permission: { feature: "users", action: "view" }, query: q }, async ({ query, sites, site, admin }) => {
  const k = query as any;
  // Non-super admins only see (non super-admin) users who have a role on one of their sites.
  const onSites = inArray(adminUsers.id, db.select({ id: userSiteRoles.userId }).from(userSiteRoles).where(inArray(userSiteRoles.siteId, sites)));
  // A selected site narrows the list to people with a role there (super admins have access everywhere, so they stay).
  const scope = admin.isSuperAdmin ? (site ? or(eq(adminUsers.isSuperAdmin, true), onSites) : undefined) : and(eq(adminUsers.isSuperAdmin, false), onSites);
  const w = where(isNull(adminUsers.deletedAt), scope, searchAny([adminUsers.name, adminUsers.email], k.q), qs(k.status) ? eq(adminUsers.status, qs(k.status) as "active" | "disabled") : undefined);
  const [{ n }] = await db.select({ n: count() }).from(adminUsers).where(w);
  const rows = await db.select().from(adminUsers).where(w)
    .orderBy(orderBy({ name: adminUsers.name, email: adminUsers.email, lastLoginAt: adminUsers.lastLoginAt, createdAt: adminUsers.createdAt }, k.sort, k.order, adminUsers.name))
    .limit(pageWindow(k).limit).offset(pageWindow(k).offset);
  const acc = await accessOf(rows.map((r) => r.id));
  return paged(rows.map((u) => ({ ...publicUser(u), access: (acc.get(u.id) ?? []).filter((a) => admin.isSuperAdmin || sites.includes(a.siteId)) })), pageMeta(k, n));
});

const body = z.object({
  email: z.string().trim().email().max(200), name: z.string().trim().min(2).max(120), access: accessInput, isSuperAdmin: z.boolean().optional(),
  password: z.string().max(200).optional(),
});

/** Create a user. Without a password an invite e-mail with a set-password link (valid 3 days) is sent. */
export const POST = route({ auth: "admin", permission: { feature: "users", action: "create" }, body }, async ({ body: b, admin, ip, requestId, req }) => {
  if (b.isSuperAdmin && !admin.isSuperAdmin) throw forbidden("Only a Super Admin can create another Super Admin");
  if (!b.isSuperAdmin && !b.access.length) throw badRequest("Give the user a role on at least one site");
  const grants = await resolveGrants(admin, b.access, "create");
  if (b.password) { const p = passwordProblem(b.password, { min: 10, context: [b.email, b.name] }); if (p) throw badRequest(p); }
  const email = b.email.toLowerCase();
  const [dupe] = await db.select({ id: adminUsers.id }).from(adminUsers).where(and(eq(adminUsers.email, email), isNull(adminUsers.deletedAt))).limit(1);
  if (dupe) throw conflict("A user with this e-mail already exists");
  const user = await db.transaction(async (tx) => {
    const [u] = await tx.insert(adminUsers).values({ email, name: b.name, passwordHash: await hashPassword(b.password ?? randomToken(24)), isSuperAdmin: !!b.isSuperAdmin }).returning();
    if (grants.length) await tx.insert(userSiteRoles).values(grants.map((g) => ({ userId: u.id, siteId: g.siteId, roleId: g.roleId })));
    return u;
  });
  const inviteUrl = b.password ? undefined : await sendSetupLink(user, trustedOrigin(req), "invite");
  await audit({ admin, ip, requestId }, { action: "user.create", entity: "admin_user", entityId: user.id, after: { email, name: b.name, isSuperAdmin: !!b.isSuperAdmin, access: grants.map((g) => `${g.siteKey}:${g.roleKey}`) } });
  return created({ ...publicUser(user), access: grants.map((g) => ({ siteKey: g.siteKey, roleKey: g.roleKey })), ...(inviteUrl ? { inviteUrl } : {}) });
});

