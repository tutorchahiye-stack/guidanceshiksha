import { eq } from "drizzle-orm";
import { z } from "zod";
import { ApiResult, audit, badRequest, route } from "../../_lib/deps";
import { db } from "@/server/db";
import { adminUsers } from "@/server/db/schema";
import { hashPassword, passwordProblem, verifyPassword } from "@/server/auth/password";
import { sessionCookieFor } from "../../_lib/me";

/** Changes the password, revokes every other session (token_version++) and re-issues this session's cookie. */
export const POST = route(
  { auth: "admin", body: z.object({ currentPassword: z.string().min(1).max(200), newPassword: z.string().min(1).max(200) }), rateLimit: { key: "admin-chpw", limit: 10, windowSec: 900 } },
  async ({ body, admin, ip, requestId }) => {
    const [u] = await db.select().from(adminUsers).where(eq(adminUsers.id, admin.userId)).limit(1);
    if (!u || !(await verifyPassword(body.currentPassword, u.passwordHash))) throw badRequest("Current password is incorrect");
    const problem = passwordProblem(body.newPassword, { min: 10, context: [admin.email, admin.name] });
    if (problem) throw badRequest(problem);
    if (body.currentPassword === body.newPassword) throw badRequest("Choose a different password");
    const [nu] = await db.update(adminUsers).set({ passwordHash: await hashPassword(body.newPassword), tokenVersion: u.tokenVersion + 1 }).where(eq(adminUsers.id, u.id)).returning();
    await audit({ admin, ip, requestId }, { action: "auth.password_change", entity: "admin_user", entityId: u.id });
    return new ApiResult({ changed: true }, { headers: { "Set-Cookie": await sessionCookieFor(nu) } });
  },
);
