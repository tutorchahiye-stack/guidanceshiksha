/**
 * Media pipeline (admin uploads): validates, sanitises and optimises an uploaded file, stores it in the PUBLIC bucket and
 * returns what to persist in `media_assets`.
 *
 *  - png / jpg / webp  -> auto-rotate (EXIF), fit inside 2000x2000 (never upscaled), re-encoded as WebP q80, plus a 400px WebP thumbnail
 *  - svg               -> sanitised (scripts, event handlers, foreignObject, external refs removed), stored as image/svg+xml
 *  - pdf               -> stored untouched (magic-byte checked)
 *  Max 5 MB per upload. Thumbnail key = `thumbKeyOf(key)` (only raster WebP assets have one).
 */
import { createHash } from "node:crypto";
import sharp from "sharp";
import { ApiError } from "../api/errors";
import { getStorageProvider, makeKey } from "../providers/storage";
import { assetUrl } from "../content/settings";
import type { mediaAssets } from "../db/schema";

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
export const MAX_DIMENSION = 2000;
export const THUMB_WIDTH = 400;
export const MEDIA_ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "application/pdf"] as const;
export type MediaMime = (typeof MEDIA_ACCEPT)[number];

export const thumbKeyOf = (key: string): string => key.replace(/\.webp$/, "-t.webp");

function sniff(b: Buffer): MediaMime | null {
  if (b.length > 4 && b.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  const head = b.subarray(0, 1024).toString("utf8").replace(/^﻿/, "").trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg")) || (head.startsWith("<!--") && head.includes("<svg"))) return "image/svg+xml";
  return null;
}

/** Removes everything that can execute or load remote content from an SVG. Throws when it is not a usable SVG. */
export function sanitizeSvg(input: string): string {
  let s = input.replace(/^﻿/, "");
  if (/<!ENTITY/i.test(s)) throw new ApiError(400, "BAD_REQUEST", "This SVG uses entities and was rejected");
  s = s.replace(/<!DOCTYPE[^>]*>/gi, "").replace(/<\?(?!xml)[\s\S]*?\?>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<\s*(script|foreignObject|iframe|object|embed|audio|video|canvas|link|meta|animate|set|handler|listener)\b[\s\S]*?(<\s*\/\s*\1\s*>|\/\s*>)/gi, "");
  s = s.replace(/<\s*(script|foreignObject|iframe|object|embed)\b[^>]*>/gi, "");
  s = s.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  s = s.replace(/\s+(xlink:href|href|src)\s*=\s*("\s*(?!#|data:image\/(png|jpe?g|webp|gif);base64,)[^"]*"|'\s*(?!#|data:image\/(png|jpe?g|webp|gif);base64,)[^']*')/gi, "");
  s = s.replace(/@import[^;]*;?/gi, "").replace(/url\(\s*(['"]?)\s*(?!#|data:image\/)[^)]*\1\s*\)/gi, "none");
  s = s.replace(/javascript:/gi, "");
  if (!/<svg[\s>]/i.test(s)) throw new ApiError(400, "BAD_REQUEST", "That file is not a valid SVG");
  return s.trim();
}

export type ProcessedMedia = {
  mime: string; ext: string; body: Buffer; width: number | null; height: number | null; thumb: Buffer | null; checksum: string; sizeBytes: number;
};

export async function processUpload(name: string, declaredMime: string, input: Buffer): Promise<ProcessedMedia> {
  if (!input.length) throw new ApiError(400, "BAD_REQUEST", "File is empty");
  if (input.length > MAX_MEDIA_BYTES) throw new ApiError(400, "BAD_REQUEST", "File must be 5 MB or smaller");
  const real = sniff(input);
  if (!real) throw new ApiError(400, "BAD_REQUEST", "Only PNG, JPG, WebP, SVG or PDF files are allowed");
  if (declaredMime && declaredMime !== real && !(declaredMime === "image/jpg" && real === "image/jpeg") && !(declaredMime === "text/xml" && real === "image/svg+xml")
    && !(declaredMime === "application/octet-stream")) {
    throw new ApiError(400, "BAD_REQUEST", `The file content does not match its type (${declaredMime})`);
  }
  void name;
  const done = (p: Omit<ProcessedMedia, "checksum" | "sizeBytes">): ProcessedMedia => ({ ...p, checksum: createHash("sha256").update(p.body).digest("hex"), sizeBytes: p.body.length });

  if (real === "application/pdf") return done({ mime: real, ext: "pdf", body: input, width: null, height: null, thumb: null });
  if (real === "image/svg+xml") {
    const clean = Buffer.from(sanitizeSvg(input.toString("utf8")), "utf8");
    let width: number | null = null, height: number | null = null;
    try { const m = await sharp(clean).metadata(); width = m.width ?? null; height = m.height ?? null; } catch { /* viewBox-less svg: dimensions unknown */ }
    return done({ mime: real, ext: "svg", body: clean, width, height, thumb: null });
  }
  try {
    const out = await sharp(input, { failOn: "error" }).rotate().resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const thumb = await sharp(out.data).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
    return done({ mime: "image/webp", ext: "webp", body: out.data, width: out.info.width, height: out.info.height, thumb });
  } catch {
    throw new ApiError(400, "BAD_REQUEST", "This image could not be read. Try saving it again as PNG or JPG.");
  }
}

/** Stores the processed file (+ thumbnail) in the public bucket under media/<site|shared>/<folder>/. */
export async function storeMedia(p: ProcessedMedia, o: { siteKey: string | null; folder: string; baseName: string }): Promise<{ key: string }> {
  const key = makeKey(`media/${o.siteKey ?? "shared"}/${o.folder}`, o.baseName, p.ext);
  const storage = getStorageProvider();
  await storage.put("public", key, p.body, p.mime);
  if (p.thumb) await storage.put("public", thumbKeyOf(key), p.thumb, "image/webp");
  return { key };
}

export async function removeMediaFiles(key: string, mime: string): Promise<void> {
  const storage = getStorageProvider();
  await storage.remove("public", key).catch(() => {});
  if (mime === "image/webp") await storage.remove("public", thumbKeyOf(key)).catch(() => {});
}

export const cleanFolder = (f: unknown): string => String(f ?? "general").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30) || "general";

export const mediaDto = (r: typeof mediaAssets.$inferSelect) => ({
  id: r.id, siteId: r.siteId, key: r.key, url: assetUrl(r.key) ?? r.url, thumbUrl: r.mime === "image/webp" ? assetUrl(thumbKeyOf(r.key)) : r.mime === "image/svg+xml" ? assetUrl(r.key) : null,
  mime: r.mime, sizeBytes: r.sizeBytes, width: r.width, height: r.height, alt: r.alt, title: r.title, folder: r.folder, createdAt: r.createdAt.toISOString(),
  kind: r.mime === "application/pdf" ? "pdf" : "image",
});

