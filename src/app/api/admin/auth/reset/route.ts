import { z } from "zod";
import { audit, route } from "../../_lib/deps";
import { resetPasswordWithToken } from "@/server/auth/reset";

export const POST = route(
  { body: z.object({ token: z.string().min(10).max(200), password: z.string().min(1).max(200) }), rateLimit: { key: "admin-reset", limit: 10, windowSec: 3600 } },
  async ({ body, ip, requestId }) => {
    await resetPasswordWithToken("admin", body.token, body.password);
    await audit({ admin: null, ip, requestId }, { action: "auth.password_reset", entity: "admin_user" });
    return { reset: true };
  },
);
