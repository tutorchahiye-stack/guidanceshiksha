import { z } from "zod";
import { ApiError, forbidden, notFound, route } from "@/server/api";
import { getAdminSession } from "@/server/auth/admin";
import { bucketName, getStorageProvider, readLocalFile, type Bucket } from "@/server/providers/storage";
import { can } from "@/server/rbac";
import { documentOwnerSite } from "@/server/services/student-portal";
import { getStudentSession } from "@/server/auth/student";

const TYPES: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml" };
const mimeOf = (key: string) => TYPES[key.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

const redirect = (to: string) => new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "private, no-store" } });

function bytesResponse(body: Buffer, mime: string, priv: boolean): Response {
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": mime,
      "Content-Length": String(body.length),
      "Cache-Control": priv ? "private, no-store" : "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      // uploaded SVG/PDF served from our origin: sandbox it so any script that survived sanitising cannot run with our cookies
      "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
      "Cross-Origin-Resource-Policy": "cross-origin",
    },
  });
}

/**
 * File download.
 *  - Local-dev signed links  /api/files/<bucket>/<key>?exp=&sig=  (what StorageProvider.signedUrl returns on local disk).
 *  - Public bucket           /api/files/<public bucket>/<key>
 *  - Private documents       /api/files/documents/<key>  authorised by the session: the owning student, or an admin holding applications:view
 *                            for the application's site. Supabase files are served through a short-lived signed-URL redirect.
 */
export const GET = route({ params: z.object({ path: z.array(z.string()).min(2) }) }, async ({ req, params }) => {
  const [bucketSeg, ...rest] = params.path;
  const key = rest.join("/");
  const storage = getStorageProvider();
  const bucket: Bucket | null = bucketSeg === bucketName("documents") ? "documents" : bucketSeg === bucketName("public") ? "public" : null;
  if (!bucket) throw notFound();
  const q = req.nextUrl.searchParams;

  if (bucket === "public") {
    if (storage.name === "local") return bytesResponse(await readLocalFile("public", key, null, null), mimeOf(key), false);
    return redirect(storage.publicUrl("public", key));
  }

  // signed link (local dev)
  if (q.get("sig")) return bytesResponse(await readLocalFile("documents", key, q.get("exp"), q.get("sig")), mimeOf(key), true);

  // session-authorised access
  const doc = await documentOwnerSite(key);
  if (!doc) throw notFound();
  const student = await getStudentSession(req);
  let allowed = !!student && student.studentId === doc.studentId;
  if (!allowed) {
    const admin = await getAdminSession(req);
    allowed = !!admin && can(admin, doc.siteId, "applications", "view");
  }
  if (!allowed) throw (student ? forbidden() : new ApiError(401, "UNAUTHORIZED", "Please log in to view this file"));

  const signed = await storage.signedUrl("documents", key, 60);
  if (storage.name !== "local") return redirect(signed);
  const u = new URL(signed, "http://local");
  return bytesResponse(await readLocalFile("documents", key, u.searchParams.get("exp"), u.searchParams.get("sig")), doc.mime ?? mimeOf(key), true);
});
