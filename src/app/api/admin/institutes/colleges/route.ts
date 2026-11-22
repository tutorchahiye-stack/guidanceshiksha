import { and, asc, isNull } from "drizzle-orm";
import { z } from "zod";
import { forbidden, route, searchAny, where } from "../../_lib/deps";
import { colleges } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";

/** GET ?q=mait : small college search for the "link to a college" picker (id, name, city). */
export const GET = route({ auth: "admin", query: z.object({ q: z.string().trim().max(80).optional() }) }, async ({ query, admin }) => {
  if (!can(admin, "all", "content", "view") && !can(admin, "all", "colleges", "view")) throw forbidden();
  const rows = await db.select({ id: colleges.id, name: colleges.name, shortName: colleges.shortName, city: colleges.city }).from(colleges)
    .where(where(and(isNull(colleges.deletedAt)), searchAny([colleges.name, colleges.shortName], query.q))).orderBy(asc(colleges.name)).limit(25);
  return rows;
});
