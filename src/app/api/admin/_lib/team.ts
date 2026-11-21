/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { badRequest, forbidden, notFound } from "./deps";
import { adminUsers, passwordResetTokens, roles, userSiteRoles } from "@/server/db/schema";
import { db, type DbOrTx } from "@/server/db";
import { randomToken } from "@/server/auth/password";
import { getEmailProvider } from "@/server/providers/email";
import { env, isProd } from "@/server/env";
import { requirePermission, type AdminSession } from "@/server/rbac";
import { getSiteByKey, listSites } from "@/server/services/sites";

export const accessInput = z.array(z.object({ siteKey: z.string().max(32), roleKey: z.string().max(40) })).max(10);
export type AccessInput = z.infer<typeof accessInput>;

/** Resolve + authorise a list of (site, role) grants for the acting admin. */
export async function resolveGrants(admin: AdminSession, grants: AccessInput, action: "create" | "edit") {
  const out: { siteId: string; siteKey: string; roleId: string; roleKey: string }[] = [];
  const seen = new Set<string>();
  for (const g of grants) {
    const site = await getSiteByKey(g.siteKey);
    if (!site) throw notFound(`Unknown site "${g.siteKey}"`);
    if (seen.has(site.id)) throw badRequest("Only one role per site");
    seen.add(site.id);
    requirePermission(admin, site.id, "users", action);
    if (g.roleKey === "super_admin") throw badRequest("Super Admin is an account flag, not a per-site role");
    const [role] = await db.select().from(roles).where(eq(roles.key, g.roleKey)).limit(1);
    if (!role) throw badRequest(`Unknown role "${g.roleKey}"`);
    out.push({ siteId: site.id, siteKey: site.key, roleId: role.id, roleKey: role.key });
  }
  return out;
}

export async function accessOf(userIds: string[]) {
  if (!userIds.length) return new Map<string, { siteKey: string; siteId: string; roleKey: string; roleLabel: string }[]>();
  const all = await listSites();
  const rows = await db.select({ userId: userSiteRoles.userId, siteId: userSiteRoles.siteId, roleKey: roles.key, roleLabel: roles.label })
    .from(userSiteRoles).innerJoin(roles, eq(roles.id, userSiteRoles.roleId)).where(inArray(userSiteRoles.userId, userIds));
  const m = new Map<string, { siteKey: string; siteId: string; roleKey: string; roleLabel: string }[]>();
  for (const r of rows) {
    const k = all.find((s) => s.id === r.siteId)?.key;
    if (!k) continue;
    (m.get(r.userId) ?? m.set(r.userId, []).get(r.userId)!).push({ siteKey: k, siteId: r.siteId, roleKey: r.roleKey, roleLabel: r.roleLabel });
  }
  return m;
}

export async function loadUser(id: string) {
  const [u] = await db.select().from(adminUsers).where(and(eq(adminUsers.id, id))).limit(1);
  if (!u || u.deletedAt) throw notFound("User not found");
  return u;
}

export const publicUser = (u: typeof adminUsers.$inferSelect) => ({
  id: u.id, name: u.name, email: u.email, status: u.status, isSuperAdmin: u.isSuperAdmin, lastLoginAt: u.lastLoginAt, createdAt: u.createdAt, lockedUntil: u.lockedUntil,
});

/** Create a one-time password-setup token (SHA-256 stored) and e-mail the link. Returns the link only outside production. */
export async function sendSetupLink(user: { id: string; email: string; name: string }, origin: string, kind: "invite" | "reset", d: DbOrTx = db): Promise<string | undefined> {
  const token = randomToken(32);
  await d.insert(passwordResetTokens).values({
    subjectType: "admin", subjectId: user.id, tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + (kind === "invite" ? 3 * 86400_000 : 3600_000)),
  });
  const link = `${env.appUrl ?? origin}/admin/reset-password?token=${encodeURIComponent(token)}`;
  const subject = kind === "invite" ? "You have been invited to the admin panel" : "Reset your admin password";
  await getEmailProvider().send({
    to: user.email, subject,
    text: `Hello ${user.name},\n\n${kind === "invite" ? "An admin account was created for you." : "A Super Admin started a password reset for you."} Set your password here:\n${link}\n`,
    html: `<p>Hello ${user.name.replace(/[<>&]/g, "")},</p><p>${kind === "invite" ? "An admin account was created for you." : "A password reset was started for you."} <a href="${link}">Set your password</a>.</p>`,
  }).catch((e) => console.error("[team email]", e instanceof Error ? e.message : e));
  return isProd() ? undefined : link;
}

export function assertSelfSafe(admin: AdminSession, targetId: string, what: string): void {
  if (admin.userId === targetId) throw forbidden(`You cannot ${what} your own account`);
}
