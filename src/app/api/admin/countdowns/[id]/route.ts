import { and, eq, isNull } from "drizzle-orm";
import { audit, notFound, route } from "../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../_lib/util";
import { countdowns } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";
import { countdownDto, countdownFields, countdownPatchSchema } from "@/server/services/countdowns";

async function load(id: string) {
  const [row] = await db.select().from(countdowns).where(and(eq(countdowns.id, id), isNull(countdowns.deletedAt))).limit(1);
  if (!row) throw notFound("Countdown not found");
  return row;
}
const keyOf = async (siteId: string | null) => (siteId ? (await siteKeyMap()).get(siteId) ?? null : null);

export const PATCH = route({ auth: "admin", params: idParams, body: countdownPatchSchema }, async ({ params, body, admin, ip, requestId }) => {
  const row = await load(params.id);
  await assertRowAccess(admin, row.siteId, "content", "edit");
  const [after] = await db.update(countdowns).set({ ...countdownFields(body), updatedBy: admin.userId }).where(eq(countdowns.id, row.id)).returning();
  await audit({ admin, ip, requestId }, { action: "countdown.update", entity: "countdown", entityId: row.id, siteId: row.siteId, before: countdownDto(row), after: countdownDto(after) });
  revalidateContent("countdowns", await keyOf(row.siteId));
  return countdownDto(after);
});

export const DELETE = route({ auth: "admin", params: idParams }, async ({ params, admin, ip, requestId }) => {
  const row = await load(params.id);
  await assertRowAccess(admin, row.siteId, "content", "delete");
  await db.update(countdowns).set({ deletedAt: new Date(), active: false, updatedBy: admin.userId }).where(eq(countdowns.id, row.id));
  await audit({ admin, ip, requestId }, { action: "countdown.delete", entity: "countdown", entityId: row.id, siteId: row.siteId, before: countdownDto(row) });
  revalidateContent("countdowns", await keyOf(row.siteId));
  return { deleted: true };
});
