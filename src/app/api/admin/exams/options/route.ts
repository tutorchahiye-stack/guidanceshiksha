import { asc } from "drizzle-orm";
import { route } from "../../_lib/deps";
import { exams } from "@/server/db/schema";
import { db } from "@/server/db";

/** Every exam as {id, slug, name, group} for the multi-select pickers. */
export const GET = route({ auth: "admin", permission: { feature: "colleges", action: "view" } }, async () =>
  db.select({ id: exams.id, slug: exams.slug, name: exams.name, group: exams.examGroup, published: exams.published }).from(exams).orderBy(asc(exams.sortOrder), asc(exams.name)));
