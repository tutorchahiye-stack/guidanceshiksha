import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, notFound, route } from "../../_lib/deps";
import { assertRowAccess, idParams, siteKeyMap } from "../../_lib/util";
import { adminUsers, legalPageVersions, legalPages } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";
import { cleanBlocks, isStandardLegal, legalBody, legalDto } from "@/server/services/legal-admin";

async function load(id: string) {
  const [row] = await db.select().from(legalPages).where(and(eq(legalPages.id, id), isNull(legalPages.deletedAt))).limit(1);
  if (!row) throw notFound("Page not found");
  return row;
}
const keyOf = async (siteId: string | null) => (siteId ? (await siteKeyMap()).get(siteId) ?? null : null);

/** The page plus its version history (newest first). */
export const GET = route({ auth: "admin", params: idParams }, async ({ params, admin }) => {
  const row = await load(params.id);
  await assertRowAccess(admin, row.siteId, "content", "view");
  const versions = await db.select({ id: legalPageVersions.id, version: legalPageVersions.version, title: legalPageVersions.title, note: legalPageVersions.note, createdAt: legalPageVersions.createdAt, by: adminUsers.name, blocks: legalPageVersions.body })
    .from(legalPageVersions).leftJoin(adminUsers, eq(adminUsers.id, legalPageVersions.changedBy)).where(eq(legalPageVersions.pageId, row.id)).orderBy(desc(legalPageVersions.version)).limit(100);
  return { page: legalDto(row), versions: versions.map((v) => ({ id: v.id, version: v.version, title: v.title, note: v.note, by: v.by, createdAt: v.createdAt.toISOString(), blocks: v.blocks.length, body: v.blocks })) };
});

const patch = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  body: legalBody.optional(),
  published: z.boolean().optional(),
  note: z.string().trim().max(200).optional(),
});

/** Saving title/body creates a new version (v+1) and updates "last updated". Toggling `published` alone does not. */
export const PATCH = route({ auth: "admin", params: idParams, body: patch }, async ({ params, body, admin, ip, requestId }) => {
  const row = await load(params.id);
  await assertRowAccess(admin, row.siteId, "content", "edit");
  if (body.published === false && isStandardLegal(row.slug)) throw badRequest("The standard legal pages always stay on the site (hiding one would bring back the default text). Edit the text instead.");
  const blocks = body.body ? cleanBlocks(body.body) : undefined;
  const contentChanged = (body.title !== undefined && body.title !== row.title) || (blocks !== undefined && JSON.stringify(blocks) !== JSON.stringify(row.body)) || (body.description !== undefined && (body.description || null) !== row.description);
  if (blocks && blocks.length === 0 && (body.published ?? row.published)) throw badRequest("A visible page needs some text. Add content, or switch the page to Hidden first.");
  const next = contentChanged ? row.version + 1 : row.version;
  const set: Record<string, unknown> = { updatedBy: admin.userId };
  if (body.title !== undefined) set.title = body.title;
  if (body.description !== undefined) set.description = body.description || null;
  if (blocks) set.body = blocks;
  if (body.published !== undefined) set.published = body.published;
  if (contentChanged) { set.version = next; set.effectiveAt = new Date(); }
  const after = await db.transaction(async (tx) => {
    const [r] = await tx.update(legalPages).set(set).where(eq(legalPages.id, row.id)).returning();
    if (contentChanged) await tx.insert(legalPageVersions).values({ pageId: row.id, version: next, title: r.title, body: r.body, changedBy: admin.userId, note: body.note || null });
    return r;
  });
  await audit({ admin, ip, requestId }, { action: "legal.update", entity: "legal_page", entityId: row.id, siteId: row.siteId, before: { title: row.title, version: row.version, published: row.published, blocks: row.body.length }, after: { title: after.title, version: after.version, published: after.published, blocks: after.body.length } });
  revalidateContent("legal", await keyOf(row.siteId));
  return legalDto(after);
});

/** Custom pages only (the four standard pages can be hidden, not removed). */
export const DELETE = route({ auth: "admin", params: idParams }, async ({ params, admin, ip, requestId }) => {
  const row = await load(params.id);
  await assertRowAccess(admin, row.siteId, "content", "delete");
  if (isStandardLegal(row.slug)) throw badRequest("The standard legal pages cannot be deleted. Switch the page to Hidden instead.");
  await db.update(legalPages).set({ deletedAt: new Date(), published: false, updatedBy: admin.userId }).where(eq(legalPages.id, row.id));
  await audit({ admin, ip, requestId }, { action: "legal.delete", entity: "legal_page", entityId: row.id, siteId: row.siteId, before: { slug: row.slug, title: row.title } });
  revalidateContent("legal", await keyOf(row.siteId));
  return { deleted: true };
});
