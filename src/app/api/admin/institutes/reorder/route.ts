import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, route } from "../../_lib/deps";
import { assertRowAccess, siteKeyMap } from "../../_lib/util";
import { partnerInstitutes } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";

/** POST { ids: [...] } in marquee order (first = first logo shown). */
export const POST = route({ auth: "admin", body: z.object({ ids: z.array(z.string().min(1).max(64)).min(1).max(500) }) }, async ({ body, admin, ip, requestId }) => {
  const ids = [...new Set(body.ids)];
  const rows = await db.select().from(partnerInstitutes).where(and(inArray(partnerInstitutes.id, ids), isNull(partnerInstitutes.deletedAt)));
  if (rows.length !== ids.length) throw badRequest("Some institutes no longer exist. Reload the page.");
  for (const r of rows) await assertRowAccess(admin, r.siteId, "content", "edit");
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) await tx.update(partnerInstitutes).set({ sortOrder: (i + 1) * 10 }).where(eq(partnerInstitutes.id, id));
  });
  await audit({ admin, ip, requestId }, { action: "institute.reorder", entity: "partner_institute", after: { count: ids.length } });
  const keys = await siteKeyMap();
  for (const k of new Set(rows.map((r) => (r.siteId ? keys.get(r.siteId) ?? null : null)))) revalidateContent("partners", k);
  return { reordered: ids.length };
});
