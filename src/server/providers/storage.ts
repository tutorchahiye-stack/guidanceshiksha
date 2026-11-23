import "server-only";
/**
 * File storage. Supabase Storage (REST, service role) when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set,
 * else local disk under ./.data/uploads (dev only). Buckets: "documents" (private, signed URLs only) and
 * "public-assets" (public: banners, logos, downloads). Names configurable via STORAGE_BUCKET_*.
 *
 * Local signed URLs look like /api/files/<bucket>/<key>?exp=..&sig=..; a route that calls
 * `readLocalFile(bucket,key,exp,sig)` must exist to serve them (Supabase needs none).
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env, getAuthSecret, isProd } from "../env";
import { ApiError } from "../api/errors";

export type Bucket = "documents" | "public";
export const bucketName = (b: Bucket): string => (b === "documents" ? env.storageDocumentsBucket : env.storagePublicBucket);

export interface StorageProvider {
  readonly name: string;
  put(bucket: Bucket, key: string, body: Buffer, contentType: string): Promise<void>;
  /** Time-limited URL for private files. */
  signedUrl(bucket: Bucket, key: string, expiresInSec?: number): Promise<string>;
  /** Permanent URL for the public bucket. */
  publicUrl(bucket: Bucket, key: string): string;
  remove(bucket: Bucket, key: string): Promise<void>;
}

// ---- validation ---------------------------------------------------------------------------------
export const MAX_DOC_BYTES = 2 * 1024 * 1024;
export const DOC_MIME = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" } as const;
export type DocMime = keyof typeof DOC_MIME;

function sniff(buf: Buffer): DocMime | null {
  if (buf.length > 4 && buf.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

/** Validates size (<=2MB) and that declared mime AND magic bytes are PDF/JPG/PNG. Throws ApiError(400). */
export function validateDocument(file: { name: string; mime: string; body: Buffer }): { mime: DocMime; ext: string } {
  if (file.body.length === 0) throw new ApiError(400, "BAD_REQUEST", "File is empty");
  if (file.body.length > MAX_DOC_BYTES) throw new ApiError(400, "BAD_REQUEST", "File must be 2 MB or smaller");
  const real = sniff(file.body);
  if (!real || !(file.mime in DOC_MIME) || real !== file.mime) throw new ApiError(400, "BAD_REQUEST", "Only PDF, JPG or PNG files are allowed");
  return { mime: real, ext: DOC_MIME[real] };
}

/** Random, non-guessable key under a folder: `applications/<id>/photo-<rand>.jpg`. */
export const makeKey = (folder: string, label: string, ext: string): string =>
  `${folder.replace(/^\/+|\/+$/g, "")}/${label.replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "file"}-${randomBytes(8).toString("hex")}.${ext}`;

function safeKey(key: string): string {
  if (key.includes("..") || key.startsWith("/") || key.includes("\\")) throw new ApiError(400, "BAD_REQUEST", "Invalid storage key");
  return key;
}

// ---- Supabase -----------------------------------------------------------------------------------
class SupabaseStorage implements StorageProvider {
  readonly name = "supabase";
  constructor(private readonly url: string, private readonly serviceKey: string) {}
  private enc = (key: string) => safeKey(key).split("/").map(encodeURIComponent).join("/");
  private headers = (extra?: Record<string, string>) => ({ Authorization: `Bearer ${this.serviceKey}`, apikey: this.serviceKey, ...extra });

  async put(bucket: Bucket, key: string, body: Buffer, contentType: string) {
    const res = await fetch(`${this.url}/storage/v1/object/${bucketName(bucket)}/${this.enc(key)}`, {
      method: "POST",
      headers: this.headers({ "Content-Type": contentType, "x-upsert": "true" }),
      body: new Uint8Array(body),
    });
    if (!res.ok) throw new Error(`Supabase storage upload failed (${res.status})`);
  }
  async signedUrl(bucket: Bucket, key: string, expiresInSec = 300) {
    const res = await fetch(`${this.url}/storage/v1/object/sign/${bucketName(bucket)}/${this.enc(key)}`, {
      method: "POST",
      headers: this.headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({ expiresIn: expiresInSec }),
    });
    const json = (await res.json().catch(() => ({}))) as { signedURL?: string };
    if (!res.ok || !json.signedURL) throw new Error(`Supabase signed URL failed (${res.status})`);
    return `${this.url}/storage/v1${json.signedURL}`;
  }
  publicUrl(bucket: Bucket, key: string) {
    return `${this.url}/storage/v1/object/public/${bucketName(bucket)}/${this.enc(key)}`;
  }
  async remove(bucket: Bucket, key: string) {
    const res = await fetch(`${this.url}/storage/v1/object/${bucketName(bucket)}/${this.enc(key)}`, { method: "DELETE", headers: this.headers() });
    if (!res.ok && res.status !== 404) throw new Error(`Supabase storage delete failed (${res.status})`);
  }
}

// ---- local disk (dev) ---------------------------------------------------------------------------
const localPath = (bucket: Bucket, key: string) => path.join(path.resolve(env.uploadsDir), bucketName(bucket), ...safeKey(key).split("/"));
const localSig = (bucket: Bucket, key: string, exp: number) => createHmac("sha256", getAuthSecret()).update(`${bucketName(bucket)}|${key}|${exp}`).digest("base64url");

class LocalStorage implements StorageProvider {
  readonly name = "local";
  async put(bucket: Bucket, key: string, body: Buffer) {
    const p = localPath(bucket, key);
    await mkdir(path.dirname(p), { recursive: true });
    await writeFile(p, body);
  }
  async signedUrl(bucket: Bucket, key: string, expiresInSec = 300) {
    const exp = Math.floor(Date.now() / 1000) + expiresInSec;
    return `/api/files/${bucketName(bucket)}/${safeKey(key)}?exp=${exp}&sig=${localSig(bucket, key, exp)}`;
  }
  publicUrl(bucket: Bucket, key: string) {
    return `/api/files/${bucketName(bucket)}/${safeKey(key)}?public=1`;
  }
  async remove(bucket: Bucket, key: string) {
    await rm(localPath(bucket, key), { force: true });
  }
}

/** For the local `/api/files/[...path]` route: validates the signature/expiry and returns the bytes. */
export async function readLocalFile(bucket: Bucket, key: string, exp: string | null, sig: string | null): Promise<Buffer> {
  if (getStorageProvider().name !== "local") throw new ApiError(404, "NOT_FOUND");
  if (bucket !== "public") {
    const e = Number(exp);
    const expected = Buffer.from(localSig(bucket, key, e));
    const given = Buffer.from(sig ?? "");
    if (!e || e < Date.now() / 1000 || expected.length !== given.length || !timingSafeEqual(expected, given)) throw new ApiError(403, "FORBIDDEN", "Link expired or invalid");
  }
  try { return await readFile(localPath(bucket, key)); } catch { throw new ApiError(404, "NOT_FOUND"); }
}

let instance: StorageProvider | undefined;
export function getStorageProvider(): StorageProvider {
  if (!instance) {
    if (env.supabaseUrl && env.supabaseServiceRoleKey) instance = new SupabaseStorage(env.supabaseUrl.replace(/\/+$/, ""), env.supabaseServiceRoleKey);
    else {
      if (isProd()) console.warn("[storage] Supabase not configured in production: using local disk (ephemeral on Vercel!)");
      instance = new LocalStorage();
    }
  }
  return instance;
}

/** Validate + store an applicant document in the private bucket. Returns what to save in application_documents. */
export async function storeApplicationDocument(applicationId: string, type: string, file: { name: string; mime: string; body: Buffer }) {
  const { mime, ext } = validateDocument(file);
  const key = makeKey(`applications/${applicationId}`, type, ext);
  await getStorageProvider().put("documents", key, file.body, mime);
  return { storageBucket: bucketName("documents"), storageKey: key, fileName: file.name.slice(0, 200), mimeType: mime, sizeBytes: file.body.length };
}
