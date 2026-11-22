import { asc, isNull } from "drizzle-orm";
import { route } from "../../_lib/deps";
import { courses, departments, ipuProgrammeCodes } from "@/server/db/schema";
import { db } from "@/server/db";

/** Dropdown data for the course pickers (departments, every live course, known IPU programme codes). Not paginated. */
export const GET = route({ auth: "admin", permission: { feature: "colleges", action: "view" } }, async () => {
  const deps = await db.select({ id: departments.id, title: departments.title, slug: departments.slug, active: departments.active }).from(departments).where(isNull(departments.deletedAt)).orderBy(asc(departments.sortOrder), asc(departments.title));
  const cs = await db.select({
    id: courses.id, name: courses.name, level: courses.level, departmentId: courses.departmentId, durationText: courses.durationText, ipuProgrammeCode: courses.ipuProgrammeCode, stream: courses.stream, active: courses.active,
  }).from(courses).where(isNull(courses.deletedAt)).orderBy(asc(courses.name));
  const codes = await db.select({ code: ipuProgrammeCodes.code, label: ipuProgrammeCodes.label }).from(ipuProgrammeCodes).orderBy(asc(ipuProgrammeCodes.code));
  return { departments: deps, courses: cs, ipuCodes: codes };
});
