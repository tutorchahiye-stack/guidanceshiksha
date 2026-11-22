import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, route } from "../../_lib/deps";
import { assertRowAccess, siteKeyMap } from "../../_lib/util";
import { countdowns } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";

/** POST { ids: [...] } in the order you want them (first = highest priority = the one shown on the site). Priorities are rewritten as 100, 90, 80 ... */
export const POST = route({ auth: "admin", body: z.object({ ids: z.array(z.string().min(1).max(64)).min(1).max(100) }) }, async ({ body, admin, ip, requestId }) => {
  const ids = [...new Set(body.ids)];
  const rows = await db.select().from(countdowns).where(and(inArray(countdowns.id, ids), isNull(countdowns.deletedAt)));
  if (rows.length !== ids.length) throw badRequest("Some countdowns no longer exist. Reload the page.");
  for (const r of rows) await assertRowAccess(admin, r.siteId, "content", "edit");
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) await tx.update(countdowns).set({ priority: Math.max(0, 100 - i * 10), updatedBy: admin.userId }).where(eq(countdowns.id, id));
  });
  await audit({ admin, ip, requestId }, { action: "countdown.reorder", entity: "countdown", after: { ids } });
  const keys = await siteKeyMap();
  const siteKeys = new Set(rows.map((r) => (r.siteId ? keys.get(r.siteId) ?? null : null)));
  for (const k of siteKeys) revalidateContent("countdowns", k);
  return { reordered: ids.length };
});
