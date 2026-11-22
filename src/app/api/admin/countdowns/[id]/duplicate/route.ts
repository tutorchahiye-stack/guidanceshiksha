import { and, eq, isNull } from "drizzle-orm";
import { audit, notFound, route } from "../../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../../_lib/util";
import { countdowns } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";
import { countdownDto } from "@/server/services/countdowns";

/** Copies a countdown (inactive, label + " (copy)") so it can be edited into the next deadline. */
export const POST = route({ auth: "admin", params: idParams }, async ({ params, admin, ip, requestId }) => {
  const [row] = await db.select().from(countdowns).where(and(eq(countdowns.id, params.id), isNull(countdowns.deletedAt))).limit(1);
  if (!row) throw notFound("Countdown not found");
  await assertRowAccess(admin, row.siteId, "content", "create");
  const { id, createdAt, updatedAt, deletedAt, ...rest } = row;
  void id; void createdAt; void updatedAt; void deletedAt;
  const [copy] = await db.insert(countdowns).values({ ...rest, label: `${row.label} (copy)`.slice(0, 160), active: false, priority: Math.max(0, row.priority - 1), createdBy: admin.userId, updatedBy: admin.userId }).returning();
  await audit({ admin, ip, requestId }, { action: "countdown.duplicate", entity: "countdown", entityId: copy.id, siteId: copy.siteId, after: { from: row.id } });
  revalidateContent("countdowns", row.siteId ? (await siteKeyMap()).get(row.siteId) ?? null : null);
  return countdownDto(copy);
});
