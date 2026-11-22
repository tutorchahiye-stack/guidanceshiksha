/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, notFound, route } from "../../_lib/deps";
import { plainAliases } from "@/components/admin/catalog/top";
import { collegeProgrammes, courses, examCourses } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";

/**
 * Merge duplicate courses into one. Colleges' programmes and exam links move to `keepId`; the merged courses are
 * soft-deleted and their names/aliases are kept as aliases of the survivor. `dryRun` only reports the impact.
 */
export const POST = route(
  { auth: "admin", permission: { feature: "colleges", action: "edit" }, body: z.object({ keepId: z.string().uuid(), mergeIds: z.array(z.string().uuid()).min(1).max(50), dryRun: z.boolean().optional() }) },
  async ({ body, admin, ip, requestId }) => {
    if (body.mergeIds.includes(body.keepId)) throw badRequest("The course to keep cannot also be merged");
    const all = await db.select().from(courses).where(and(inArray(courses.id, [body.keepId, ...body.mergeIds]), isNull(courses.deletedAt)));
    const keep = all.find((c) => c.id === body.keepId);
    const merge = all.filter((c) => c.id !== body.keepId);
    if (!keep) throw notFound("Course to keep not found");
    if (merge.length !== body.mergeIds.length) throw notFound("Some courses to merge were not found");
    const mergeIds = merge.map((c) => c.id);
    const progs = await db.select().from(collegeProgrammes).where(inArray(collegeProgrammes.courseId, mergeIds));
    const keepProgs = await db.select({ collegeId: collegeProgrammes.collegeId }).from(collegeProgrammes).where(eq(collegeProgrammes.courseId, keep.id));
    const have = new Set(keepProgs.map((p) => p.collegeId));
    const moves: any[] = [];
    const drops: any[] = [];
    for (const p of progs) { if (have.has(p.collegeId)) drops.push(p); else { have.add(p.collegeId); moves.push(p); } }
    const impact = { courses: merge.length, programmesMoved: moves.length, programmesDroppedAsDuplicate: drops.length };
    if (body.dryRun) return { dryRun: true, keep: keep.name, merge: merge.map((c) => c.name), ...impact };
    await db.transaction(async (tx) => {
      if (moves.length) await tx.update(collegeProgrammes).set({ courseId: keep.id }).where(inArray(collegeProgrammes.id, moves.map((p) => p.id)));
      if (drops.length) await tx.delete(collegeProgrammes).where(inArray(collegeProgrammes.id, drops.map((p) => p.id)));
      const links = await tx.select().from(examCourses).where(inArray(examCourses.courseId, mergeIds));
      const have2 = new Set((await tx.select({ examId: examCourses.examId }).from(examCourses).where(eq(examCourses.courseId, keep.id))).map((x) => x.examId));
      const fresh = Array.from(new Set(links.map((l) => l.examId))).filter((e) => !have2.has(e));
      if (fresh.length) await tx.insert(examCourses).values(fresh.map((examId) => ({ examId, courseId: keep.id })));
      await tx.delete(examCourses).where(inArray(examCourses.courseId, mergeIds));
      const names = new Set(plainAliases(keep.aliases).map((a) => a.toLowerCase()));
      const add: string[] = [];
      for (const m of merge) for (const n of [m.name, ...plainAliases(m.aliases)]) if (n.toLowerCase() !== keep.name.toLowerCase() && !names.has(n.toLowerCase())) { names.add(n.toLowerCase()); add.push(n); }
      const patch: Record<string, unknown> = { aliases: [...(keep.aliases ?? []), ...add] };
      if (!keep.ipuProgrammeCode) { const code = merge.find((m) => m.ipuProgrammeCode)?.ipuProgrammeCode; if (code) patch.ipuProgrammeCode = code; }
      await tx.update(courses).set(patch).where(eq(courses.id, keep.id));
      await tx.update(courses).set({ deletedAt: new Date(), slug: null }).where(inArray(courses.id, mergeIds));
    });
    await audit({ admin, ip, requestId }, { action: "course.merge", entity: "course", entityId: keep.id, before: { merged: merge.map((c) => ({ id: c.id, name: c.name })) }, after: impact });
    revalidateContent("courses");
    revalidateContent("colleges");
    revalidateContent("exams");
    return { dryRun: false, keep: keep.name, merge: merge.map((c) => c.name), ...impact };
  },
);
