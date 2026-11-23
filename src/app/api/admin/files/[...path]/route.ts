import { z } from "zod";
import { forbidden, notFound, route } from "../../_lib/deps";
import { readLocalFile, type Bucket } from "@/server/providers/storage";
import { env } from "@/server/env";
import { can } from "@/server/rbac";
import { assertAdminCan } from "@/server/api";
import { documentOwnerSite } from "@/server/services/student-portal";

const MIME: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

/**
 * Local-dev file server for signed document URLs (Supabase serves its own). Requires an admin session that may view
 * applications, plus the HMAC signature minted by the storage provider.
 */
export const GET = route({ auth: "admin", params: z.object({ path: z.array(z.string()).min(2) }), query: z.object({ exp: z.string().optional(), sig: z.string().optional(), download: z.string().optional() }) },
  async ({ params, query, admin }) => {
    if (!can(admin, "all", "applications", "view") && !can(admin, "all", "content", "view")) throw forbidden();
    const [bucketName, ...rest] = params.path;
    const bucket: Bucket = bucketName === env.storageDocumentsBucket ? "documents" : "public";
    const key = rest.join("/");
    if (bucket === "documents") {
      // a student document: the admin needs applications:view on THAT application's site (a valid signature alone is not enough)
      const doc = await documentOwnerSite(key);
      if (doc) assertAdminCan(admin, doc.siteId, "applications", "view", "File");
      else if (!can(admin, "all", "content", "view")) throw notFound();
    }
    const body = await readLocalFile(bucket, key, query.exp ?? null, query.sig ?? null).catch(() => { throw notFound(); });
    const ext = key.split(".").pop()?.toLowerCase() ?? "";
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": MIME[ext] ?? "application/octet-stream",
        "Content-Disposition": `${query.download ? "attachment" : "inline"}; filename="${(key.split("/").pop() ?? "file").replace(/[^\w.-]/g, "_")}"`,
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
      },
    });
  });
