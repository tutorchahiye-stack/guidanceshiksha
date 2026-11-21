import { z } from "zod";
import { ApiResult, route } from "@/server/api";
import { changeStudentPassword } from "@/server/services/student-portal";

export const POST = route(
  { auth: "student", body: z.object({ current: z.string().min(1).max(128), password: z.string().min(8, "Password must be at least 8 characters").max(128) }), rateLimit: { key: "student-chpw", limit: 10, windowSec: 900 } },
  async ({ student, body }) => new ApiResult({ changed: true }, { headers: { "Set-Cookie": await changeStudentPassword(student.studentId, body.current, body.password) } }),
);
