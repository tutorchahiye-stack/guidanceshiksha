import { trustedOrigin } from "@/server/auth/csrf";
import { audit, forbidden, route } from "../../../../_lib/deps";
import { assertCanManage, assertSelfSafe, loadUser, sendSetupLink } from "../../../../_lib/team";
import { idParams } from "../../../../_lib/util";

/** Send a set-password link (valid 1 hour). The user's current password keeps working until they use it. */
export const POST = route({ auth: "admin", permission: { feature: "users", action: "edit" }, params: idParams }, async ({ params, admin, ip, requestId, req }) => {
  const u = await loadUser(params.id);
  await assertCanManage(admin, u, "edit");
  if (u.isSuperAdmin && !admin.isSuperAdmin) throw forbidden("Only a Super Admin can reset a Super Admin");
  assertSelfSafe(admin, u.id, "reset from here");
  const devResetUrl = await sendSetupLink(u, trustedOrigin(req), "reset");
  await audit({ admin, ip, requestId }, { action: "user.reset_password", entity: "admin_user", entityId: u.id });
  return { sent: true, ...(devResetUrl ? { devResetUrl } : {}) };
});
