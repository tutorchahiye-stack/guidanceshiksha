import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { roles, rolePermissions } from "@/server/db/schema";
import type { AdminSession } from "@/server/rbac";
import { listSites } from "@/server/services/sites";
import { ADMIN_COOKIE, ADMIN_TTL_SEC, cookieOptions, signSession } from "@/server/auth/session";
import { ROLE_META } from "@/server/rbac-defaults";

export type MeDto = {
  user: { id: string; name: string; email: string; isSuperAdmin: boolean };
  sites: { id: string; key: string; name: string; short: string; domain: string }[];
  access: Record<string, { role: string; roleLabel: string; permissions: string[] }>;
  /** Super admins only: permission sets per role, used by the "View as role" UI preview. */
  rolePermissions?: Record<string, string[]>;
};

const roleLabel = (k: string) => (ROLE_META as Record<string, { label: string }>)[k]?.label ?? k;

export async function meDto(s: AdminSession): Promise<MeDto> {
  const all = await listSites();
  const mine = all.filter((x) => s.access[x.id]);
  const dto: MeDto = {
    user: { id: s.userId, name: s.name, email: s.email, isSuperAdmin: s.isSuperAdmin },
    sites: mine.map((x) => ({ id: x.id, key: x.key, name: x.name, short: x.shortName, domain: x.domain })),
    access: Object.fromEntries(mine.map((x) => {
      const a = s.access[x.id];
      return [x.key, { role: String(a.roleKey), roleLabel: roleLabel(String(a.roleKey)), permissions: [...a.permissions].sort() }];
    })),
  };
  if (s.isSuperAdmin) {
    const rows = await db.select({ key: roles.key, feature: rolePermissions.feature, action: rolePermissions.action }).from(roles).leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id));
    const m: Record<string, string[]> = {};
    for (const r of rows) { (m[r.key] ??= []); if (r.feature) m[r.key].push(`${r.feature}:${r.action}`); }
    dto.rolePermissions = m;
  }
  return dto;
}

/** `Set-Cookie` header value for the admin session (works outside a Next request context, unlike next/headers). */
export function serializeCookie(name: string, value: string, maxAgeSec: number): string {
  const o = cookieOptions(maxAgeSec);
  return `${name}=${value}; Path=${o.path}; Max-Age=${o.maxAge}; HttpOnly; SameSite=Lax${o.secure ? "; Secure" : ""}`;
}
export async function sessionCookieFor(user: { id: string; tokenVersion: number }): Promise<string> {
  return serializeCookie(ADMIN_COOKIE, await signSession({ sub: user.id, kind: "admin", tv: user.tokenVersion }, ADMIN_TTL_SEC), ADMIN_TTL_SEC);
}
export const clearCookie = (): string => serializeCookie(ADMIN_COOKIE, "", 0);
