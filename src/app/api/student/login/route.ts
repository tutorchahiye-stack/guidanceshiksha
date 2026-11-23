import { z } from "zod";
import { ApiResult, route } from "@/server/api";
import { authenticateStudent } from "@/server/auth/student";
import { getPortalState, studentCookieHeader } from "@/server/services/student-portal";

/** Login id = the email used at registration (a 10-digit mobile number also works). 403 + details.needsVerification when the mobile is not verified yet. */
export const POST = route(
  { body: z.object({ identifier: z.string().trim().min(3).max(120), password: z.string().min(1).max(128) }), rateLimit: { key: "student-login", limit: 30, windowSec: 900, failClosed: true } },
  async ({ body, site, ip }) => {
    const s = await authenticateStudent(body.identifier, body.password, ip);
    return new ApiResult(await getPortalState(s.id, site), { headers: { "Set-Cookie": await studentCookieHeader(s) } });
  },
);
