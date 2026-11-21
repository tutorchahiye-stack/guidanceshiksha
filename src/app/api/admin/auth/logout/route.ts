import { ApiResult, audit, route } from "../../_lib/deps";
import { getAdminSession } from "@/server/auth/admin";
import { clearCookie } from "../../_lib/me";

export const POST = route({}, async ({ req, ip, requestId }) => {
  const admin = await getAdminSession(req);
  if (admin) await audit({ admin, ip, requestId }, { action: "auth.logout", entity: "admin_user", entityId: admin.userId });
  return new ApiResult({ loggedOut: true }, { headers: { "Set-Cookie": clearCookie() } });
});
