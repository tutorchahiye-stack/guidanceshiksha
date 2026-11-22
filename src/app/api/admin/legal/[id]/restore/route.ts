import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, notFound, route } from "../../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../../_lib/util";
import { legalPageVersions, legalPages } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";
import { legalDto } from "@/server/services/legal-admin";

/** POST { version } : makes an old version current again by saving it as a NEW version (history is never rewritten). */
export const POST = route({ auth: "admin", params: idParams, body: z.object({ version: z.number().int().min(1) }) }, async ({ params, body, admin, ip, requestId }) => {
  const [row] = await db.select().from(legalPages).where(and(eq(legalPages.id, params.id), isNull(legalPages.deletedAt))).limit(1);
  if (!row) throw notFound("Page not found");
  await assertRowAccess(admin, row.siteId, "content", "edit");
  const [old] = await db.select().from(legalPageVersions).where(and(eq(legalPageVersions.pageId, row.id), eq(legalPageVersions.version, body.version))).limit(1);
  if (!old) throw notFound("That version does not exist");
  const next = row.version + 1;
  const after = await db.transaction(async (tx) => {
    const [r] = await tx.update(legalPages).set({ title: old.title, body: old.body, version: next, effectiveAt: new Date(), updatedBy: admin.userId }).where(eq(legalPages.id, row.id)).returning();
    await tx.insert(legalPageVersions).values({ pageId: row.id, version: next, title: old.title, body: old.body, changedBy: admin.userId, note: `Restored from version ${old.version}` });
    return r;
  });
  await audit({ admin, ip, requestId }, { action: "legal.restore", entity: "legal_page", entityId: row.id, siteId: row.siteId, before: { version: row.version }, after: { version: next, restoredFrom: old.version } });
  revalidateContent("legal", row.siteId ? (await siteKeyMap()).get(row.siteId) ?? null : null);
  return legalDto(after);
});
