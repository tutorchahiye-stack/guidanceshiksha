import { ApiError, audit, badRequest, forbidden, route } from "../_lib/deps";
import { getStorageProvider, makeKey } from "@/server/providers/storage";
import { can } from "@/server/rbac";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel function bodies are limited to ~4.5 MB
const KINDS = { image: ["image/jpeg", "image/png", "image/webp", "image/gif"], pdf: ["application/pdf"], file: ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"] } as const;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "application/pdf": "pdf" };

function sniff(b: Buffer): string | null {
  if (b.length > 4 && b.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.length > 6 && (b.subarray(0, 6).toString("latin1") === "GIF87a" || b.subarray(0, 6).toString("latin1") === "GIF89a")) return "image/gif";
  return null;
}
const sizeLabel = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * multipart/form-data: file (required), kind = image | pdf | file (default file), folder = banners | logos | downloads | testimonials | colleges...
 * Validates size (4 MB) and magic bytes (no SVG/HTML), stores in the PUBLIC bucket under a random key and returns { key, url }.
 * Requires create/edit on content, settings or colleges.
 */
export const POST = route({ auth: "admin" }, async ({ req, admin, site, ip, requestId }) => {
  const ok = (["content", "settings", "colleges"] as const).some((f) => can(admin, site?.id ?? "all", f, "create") || can(admin, site?.id ?? "all", f, "edit"));
  if (!ok) throw forbidden("You cannot upload files");
  let form: FormData;
  try { form = await req.formData(); } catch { throw badRequest("Send the file as multipart/form-data"); }
  const f = form.get("file");
  if (!(f instanceof File)) throw badRequest("Missing file");
  if (f.size === 0) throw badRequest("File is empty");
  if (f.size > MAX_UPLOAD_BYTES) throw new ApiError(400, "BAD_REQUEST", "File must be 4 MB or smaller");
  const kind = String(form.get("kind") ?? "file") as keyof typeof KINDS;
  if (!(kind in KINDS)) throw badRequest("kind must be image, pdf or file");
  const buf = Buffer.from(await f.arrayBuffer());
  const real = sniff(buf);
  const allowed: readonly string[] = KINDS[kind];
  if (!real || !allowed.includes(real) || (f.type && f.type !== real && !(f.type === "image/jpg" && real === "image/jpeg"))) {
    throw badRequest(kind === "pdf" ? "Only PDF files are allowed" : kind === "image" ? "Only JPG, PNG, WebP or GIF images are allowed" : "Only images or PDF files are allowed");
  }
  const folder = String(form.get("folder") ?? "misc").replace(/[^a-z0-9-]/gi, "").slice(0, 30) || "misc";
  const key = makeKey(`uploads/${site?.key ?? "shared"}/${folder}`, f.name.replace(/\.[^.]+$/, ""), EXT[real]);
  const storage = getStorageProvider();
  await storage.put("public", key, buf, real);
  const url = storage.publicUrl("public", key);
  await audit({ admin, ip, requestId }, { action: "upload.create", entity: "file", entityId: key, siteId: site?.id, after: { name: f.name, mime: real, bytes: buf.length, folder } });
  return { key, url, mime: real, sizeBytes: buf.length, sizeLabel: sizeLabel(buf.length), fileName: f.name.slice(0, 200), fileType: EXT[real] };
});
