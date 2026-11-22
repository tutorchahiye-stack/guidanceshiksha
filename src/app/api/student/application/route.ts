import { z } from "zod";
import { route } from "@/server/api";
import { getPortalState, saveStep } from "@/server/services/student-portal";

export const GET = route({ auth: "student" }, async ({ student, site }) => (await getPortalState(student.studentId, site)).app);

/** Autosave one step (1 address, 2 academic, 3 course, 4 document ticks, 5 personal details). Server validation mirrors the portal rules. */
export const PUT = route(
  { auth: "student", body: z.object({ step: z.number().int().min(1).max(5), data: z.record(z.string(), z.unknown()) }), rateLimit: { key: "student-app-save", limit: 120, windowSec: 600 } },
  async ({ student, site, body }) => saveStep(student.studentId, site, body.step, body.data),
);
