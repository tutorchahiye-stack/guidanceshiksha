/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, count, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { ApiResult, audit, badRequest, forbidden, listQuery, pageMeta, pageWindow, route, searchAny, where } from "../_lib/deps";
import { mediaAssets } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { assetUrl } from "@/server/content/settings";
import { cleanFolder, mediaDto, processUpload, storeMedia } from "@/server/services/media";

const uploaderOk = (admin: Parameters<typeof can>[0], siteId: string | "all") =>
  (["content", "settings", "colleges"] as const).some((f) => can(admin, siteId, f, "create") || can(admin, siteId, f, "edit"));

const query = listQuery.extend({ folder: z.string().trim().max(30).optional(), type: z.enum(["image", "pdf"]).optional() });

/** GET /api/admin/media?q=&folder=&type=image|pdf&page=&pageSize= : library for the sites the admin can access (plus shared files). */
export const GET = route({ auth: "admin", query }, async ({ query: q, sites, admin }) => {
  if (!uploaderOk(admin, "all") && !can(admin, "all", "content", "view")) throw forbidden();
  const scope = or(inArray(mediaAssets.siteId, sites), isNull(mediaAssets.siteId));
  const w = where(
    scope, isNull(mediaAssets.deletedAt),
    q.folder ? eq(mediaAssets.folder, q.folder) : undefined,
    q.type === "pdf" ? eq(mediaAssets.mime, "application/pdf") : q.type === "image" ? inArray(mediaAssets.mime, ["image/webp", "image/svg+xml", "image/png", "image/jpeg"]) : undefined,
    searchAny([mediaAssets.title, mediaAssets.alt, mediaAssets.key], q.q),
  );
  const [{ n }] = await db.select({ n: count() }).from(mediaAssets).where(w);
  const rows = await db.select().from(mediaAssets).where(w).orderBy(desc(mediaAssets.createdAt)).limit(pageWindow(q).limit).offset(pageWindow(q).offset);
  const folders = await db.selectDistinct({ folder: mediaAssets.folder }).from(mediaAssets).where(and(scope, isNull(mediaAssets.deletedAt)));
  return new ApiResult(rows.map(mediaDto), { meta: { ...pageMeta(q, n), folders: folders.map((f) => f.folder).sort() } });
});

/**
 * POST multipart/form-data: file (required), folder (default "general"), alt, title. `?site=<key>` files the upload under that site
 * (otherwise it is shared). PNG/JPG/WebP are converted to WebP (max 2000px) with a 400px thumbnail; SVG is sanitised; PDF stored as is.
 */
export const POST = route({ auth: "admin" }, async ({ req, admin, site, ip, requestId }) => {
  if (!uploaderOk(admin, site?.id ?? "all")) throw forbidden("You cannot upload files");
  let form: FormData;
  try { form = await req.formData(); } catch { throw badRequest("Send the file as multipart/form-data"); }
  const f = form.get("file");
  if (!(f instanceof File)) throw badRequest("Choose a file to upload");
  const folder = cleanFolder(form.get("folder"));
  const alt = String(form.get("alt") ?? "").trim().slice(0, 300) || null;
  const baseName = f.name.replace(/\.[^.]+$/, "");
  const title = (String(form.get("title") ?? "").trim() || baseName).slice(0, 200);
  const p = await processUpload(f.name, f.type, Buffer.from(await f.arrayBuffer()));

  const siteCond = site ? eq(mediaAssets.siteId, site.id) : isNull(mediaAssets.siteId);
  const [dup] = await db.select().from(mediaAssets).where(and(eq(mediaAssets.checksum, p.checksum), siteCond, isNull(mediaAssets.deletedAt))).limit(1);
  if (dup) return { ...mediaDto(dup), duplicate: true };

  const { key } = await storeMedia(p, { siteKey: site?.key ?? null, folder, baseName });
  const [row] = await db.insert(mediaAssets).values({
    siteId: site?.id ?? null, key, bucket: "public-assets", url: assetUrl(key), mime: p.mime, sizeBytes: p.sizeBytes, width: p.width, height: p.height,
    alt, title, folder, checksum: p.checksum, uploadedBy: admin.userId,
  }).returning();
  await audit({ admin, ip, requestId }, { action: "media.upload", entity: "media_asset", entityId: row.id, siteId: site?.id, after: { key, mime: p.mime, bytes: p.sizeBytes, folder } });
  return new ApiResult({ ...mediaDto(row), duplicate: false }, { status: 201 });
});
