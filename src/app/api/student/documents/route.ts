import { z } from "zod";
import { badRequest, created, route } from "@/server/api";
import { listDocuments, removeDocument, uploadDocument } from "@/server/services/student-portal";
import { MAX_DOC_BYTES } from "@/server/providers/storage";

export const GET = route({ auth: "student" }, async ({ student, site }) => listDocuments(student.studentId, site));

/** multipart/form-data: `type` (photo|signature|class10|class12|id_proof|category|minority|graduation|transfer|scorecard) + `file` (PDF/JPG/PNG, <= 2 MB). */
export const POST = route({ auth: "student", rateLimit: { key: "student-doc-upload", limit: 60, windowSec: 600 } }, async ({ req, student, site }) => {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_DOC_BYTES + 100_000) throw badRequest("File must be 2 MB or smaller");
  let form: FormData;
  try { form = await req.formData(); } catch { throw badRequest("Expected multipart/form-data"); }
  const type = form.get("type");
  const file = form.get("file");
  if (typeof type !== "string" || !(file instanceof File)) throw badRequest("`type` and `file` are required");
  return created(await uploadDocument(student.studentId, site, type, { name: file.name || "upload", mime: file.type, body: Buffer.from(await file.arrayBuffer()) }));
});

export const DELETE = route({ auth: "student", query: z.object({ type: z.string().min(1).max(40) }) }, async ({ student, site, query }) => {
  await removeDocument(student.studentId, site, query.type);
  return { removed: true };
});
