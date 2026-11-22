import { and, eq, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { audit, conflict, forbidden, notFound, route } from "../../_lib/deps";
import { idParams } from "../../_lib/util";
import { banners, colleges, downloads, mediaAssets, partnerInstitutes, siteSettings } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { cleanFolder, mediaDto, removeMediaFiles } from "@/server/services/media";

async function load(id: string, admin: Parameters<typeof can>[0], action: "edit" | "delete") {
  const [row] = await db.select().from(mediaAssets).where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt))).limit(1);
  if (!row) throw notFound("File not found");
  const scope = row.siteId ?? "all";
  const ok = (["content", "settings", "colleges"] as const).some((f) => can(admin, scope, f, action) || (action === "delete" && can(admin, scope, f, "edit")));
  if (!ok) throw forbidden("You cannot change this file");
  return row;
}

/** Where is this asset used? Returns human-readable places; empty = unused. */
async function usageOf(row: typeof mediaAssets.$inferSelect): Promise<string[]> {
  const out: string[] = [];
  const k = row.key;
  const s = await db.select({ id: siteSettings.siteId }).from(siteSettings).where(or(eq(siteSettings.logoLightKey, k), eq(siteSettings.logoDarkKey, k), eq(siteSettings.iconKey, k), eq(siteSettings.ogImageKey, k)));
  if (s.length) out.push(`Branding of ${s.length} site${s.length > 1 ? "s" : ""}`);
  const p = await db.select({ id: partnerInstitutes.id }).from(partnerInstitutes).where(and(isNull(partnerInstitutes.deletedAt), or(eq(partnerInstitutes.logoMediaId, row.id), eq(partnerInstitutes.logoKey, k))));
  if (p.length) out.push(`${p.length} participating institute logo${p.length > 1 ? "s" : ""}`);
  const c = await db.select({ id: colleges.id }).from(colleges).where(and(isNull(colleges.deletedAt), or(eq(colleges.logoMediaId, row.id), eq(colleges.logoKey, k))));
  if (c.length) out.push(`${c.length} college logo${c.length > 1 ? "s" : ""}`);
  const b = await db.select({ id: banners.id }).from(banners).where(and(isNull(banners.deletedAt), or(eq(banners.imageKey, k), eq(banners.mobileImageKey, k))));
  if (b.length) out.push(`${b.length} banner${b.length > 1 ? "s" : ""}`);
  const d = await db.select({ id: downloads.id }).from(downloads).where(and(isNull(downloads.deletedAt), eq(downloads.storageKey, k)));
  if (d.length) out.push(`${d.length} download${d.length > 1 ? "s" : ""}`);
  return out;
}

const patch = z.object({ alt: z.string().trim().max(300).nullable().optional(), title: z.string().trim().min(1).max(200).optional(), folder: z.string().trim().max(30).optional() });

export const GET = route({ auth: "admin", params: idParams }, async ({ params, admin }) => {
  const row = await load(params.id, admin, "edit");
  return { ...mediaDto(row), usedIn: await usageOf(row) };
});

export const PATCH = route({ auth: "admin", params: idParams, body: patch }, async ({ params, body, admin, ip, requestId }) => {
  const row = await load(params.id, admin, "edit");
  const set: Record<string, unknown> = {};
  if (body.alt !== undefined) set.alt = body.alt || null;
  if (body.title !== undefined) set.title = body.title;
  if (body.folder !== undefined) set.folder = cleanFolder(body.folder);
  if (!Object.keys(set).length) return mediaDto(row);
  const [after] = await db.update(mediaAssets).set(set).where(eq(mediaAssets.id, row.id)).returning();
  await audit({ admin, ip, requestId }, { action: "media.update", entity: "media_asset", entityId: row.id, siteId: row.siteId, before: { alt: row.alt, title: row.title, folder: row.folder }, after: set });
  return mediaDto(after);
});

/** Blocked (409) while the file is still used somewhere: replace it there first. */
export const DELETE = route({ auth: "admin", params: idParams }, async ({ params, admin, ip, requestId }) => {
  const row = await load(params.id, admin, "delete");
  const used = await usageOf(row);
  if (used.length) throw conflict(`This file is still in use (${used.join(", ")}). Replace it there first, then delete it.`, { usedIn: used });
  await db.update(mediaAssets).set({ deletedAt: new Date() }).where(eq(mediaAssets.id, row.id));
  await removeMediaFiles(row.key, row.mime);
  await audit({ admin, ip, requestId }, { action: "media.delete", entity: "media_asset", entityId: row.id, siteId: row.siteId, before: { key: row.key, title: row.title } });
  return { deleted: true };
});
