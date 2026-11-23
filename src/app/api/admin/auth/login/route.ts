import { z } from "zod";
import { ApiError, ApiResult, audit, route } from "../../_lib/deps";
import { authenticateAdmin } from "@/server/auth/admin";
import { buildSession } from "@/server/rbac";
import { meDto, sessionCookieFor } from "../../_lib/me";

/** POST { email, password } sets the httpOnly admin_session cookie. 401 generic on bad credentials, 429 when locked. */
export const POST = route(
  { body: z.object({ email: z.string().trim().min(3).max(200), password: z.string().min(1).max(200) }), rateLimit: { key: "admin-login-ip", limit: 60, windowSec: 900, failClosed: true } },
  async ({ body, ip, requestId, req }) => {
    try {
      const u = await authenticateAdmin(body.email, body.password, ip);
      const session = await buildSession(u);
      if (!Object.keys(session.access).length) throw new ApiError(403, "FORBIDDEN", "Your account has no site access yet. Ask a Super Admin.");
      await audit({ admin: session, ip, requestId, userAgent: req.headers.get("user-agent") }, { action: "auth.login", entity: "admin_user", entityId: u.id });
      return new ApiResult(await meDto(session), { headers: { "Set-Cookie": await sessionCookieFor(u) } });
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 429)) {
        await audit({ admin: null, ip, requestId }, { action: "auth.login_failed", entity: "admin_user", after: { email: body.email.toLowerCase(), status: e.status } });
      }
      throw e;
    }
  },
);
