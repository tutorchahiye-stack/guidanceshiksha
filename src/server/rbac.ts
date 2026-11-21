/**
 * Server-side RBAC (site x feature x action). Mirrors src/lib/rbac.ts: same feature/action names
 * (+ server-only `colleges`, `audit` features and the `export` action). The UI check is a convenience; this is the gate.
 *
 * Model: user -> user_site_roles(site, role) -> role_permissions(feature, action). Super admins
 * (admin_users.is_super_admin) bypass every check and see every site.
 */
import { and, eq } from "drizzle-orm";
import { db } from "./db/client";
import { adminUsers, rolePermissions, roles, userSiteRoles } from "./db/schema";
import { ACTIONS, FEATURES, type Action, type Feature, type Permission, type RoleKey } from "./db/enums";
import { listSites } from "./services/sites";
import { forbidden } from "./api/errors";

export type SiteAccess = { siteId: string; siteKey: string; roleKey: RoleKey | string; permissions: ReadonlySet<Permission> };

export type AdminSession = {
  userId: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  /** Keyed by site id. Super admins get an entry for every site. */
  access: Readonly<Record<string, SiteAccess>>;
};

const ALL_PERMS: ReadonlySet<Permission> = new Set(FEATURES.flatMap((f) => ACTIONS.map((a) => `${f}:${a}` as Permission)));

/** Build the session (permissions loaded fresh from DB, so role changes apply immediately). */
export async function loadAdminSession(userId: string): Promise<AdminSession | null> {
  const [u] = await db.select().from(adminUsers).where(eq(adminUsers.id, userId)).limit(1);
  if (!u || u.deletedAt || u.status !== "active") return null;
  return buildSession(u);
}

export async function buildSession(u: typeof adminUsers.$inferSelect): Promise<AdminSession> {
  const allSites = await listSites();
  const access: Record<string, SiteAccess> = {};
  if (u.isSuperAdmin) {
    for (const s of allSites) access[s.id] = { siteId: s.id, siteKey: s.key, roleKey: "super_admin", permissions: ALL_PERMS };
  } else {
    const rows = await db
      .select({ siteId: userSiteRoles.siteId, roleKey: roles.key, feature: rolePermissions.feature, action: rolePermissions.action })
      .from(userSiteRoles)
      .innerJoin(roles, eq(roles.id, userSiteRoles.roleId))
      .leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
      .where(eq(userSiteRoles.userId, u.id));
    for (const r of rows) {
      const site = allSites.find((s) => s.id === r.siteId);
      if (!site || !site.isActive) continue;
      const a = (access[r.siteId] ??= { siteId: r.siteId, siteKey: site.key, roleKey: r.roleKey, permissions: new Set<Permission>() });
      if (r.feature && r.action) (a.permissions as Set<Permission>).add(`${r.feature}:${r.action}` as Permission);
    }
  }
  return { userId: u.id, email: u.email, name: u.name, isSuperAdmin: u.isSuperAdmin, access };
}

function accessFor(session: AdminSession, site: string): SiteAccess | undefined {
  return session.access[site] ?? Object.values(session.access).find((a) => a.siteKey === site);
}

/**
 * can(session, "guidance" | siteId | "all", "leads", "view")
 * `"all"` = allowed on at least one site (matches the UI semantics).
 */
export function can(session: AdminSession | null | undefined, site: string | "all", feature: Feature, action: Action = "view"): boolean {
  if (!session) return false;
  if (session.isSuperAdmin) return true;
  const perm: Permission = `${feature}:${action}`;
  if (site === "all") return Object.values(session.access).some((a) => a.permissions.has(perm));
  return !!accessFor(session, site)?.permissions.has(perm);
}

/** Throws ApiError(403) unless `can(...)`. */
export function requirePermission(session: AdminSession, site: string | "all", feature: Feature, action: Action = "view"): void {
  if (!can(session, site, feature, action)) throw forbidden(`Missing permission ${feature}:${action}`);
}

/**
 * Site ids the user may touch. With feature/action, only sites where that permission is held
 * (use this to filter list queries: `inArray(leads.siteId, scopeSites(session, "leads", "view"))`).
 */
export function scopeSites(session: AdminSession | null | undefined, feature?: Feature, action: Action = "view"): string[] {
  if (!session) return [];
  return Object.values(session.access)
    .filter((a) => !feature || session.isSuperAdmin || a.permissions.has(`${feature}:${action}`))
    .map((a) => a.siteId);
}

/** Convenience for admin routes: ensure the site id/key is in scope for the permission and return its id. */
export function resolveScopedSite(session: AdminSession, site: string, feature: Feature, action: Action = "view"): string {
  const a = accessFor(session, site);
  if (!a) throw forbidden("No access to this site");
  requirePermission(session, a.siteId, feature, action);
  return a.siteId;
}

/** Used by the user-management UI. */
export async function getRoleByKey(key: string) {
  const [r] = await db.select().from(roles).where(and(eq(roles.key, key))).limit(1);
  return r ?? null;
}
