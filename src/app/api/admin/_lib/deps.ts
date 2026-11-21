/** Re-exports so route modules import server pieces from one place. */
import { forbidden } from "@/server/api";
import { requirePermission, type AdminSession } from "@/server/rbac";
import type { Action, Feature } from "@/server/db/enums";

export * from "@/server/api";

/** For non-site-scoped resources: user needs the permission on at least one site. */
export function requirePermissionOrThrow(admin: AdminSession, feature: Feature, action: Action): void {
  try { requirePermission(admin, "all", feature, action); } catch { throw forbidden(`Missing permission ${feature}:${action}`); }
}
