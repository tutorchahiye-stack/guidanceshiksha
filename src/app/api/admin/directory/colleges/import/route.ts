/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, route } from "../../../_lib/deps";
import { parseCsv } from "../../../_lib/csvparse";
import { collegeCreate, saveProgrammes } from "../../../_lib/registry";
import { slugify } from "../../../_lib/util";
import { colleges } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";
import { requirePermission } from "@/server/rbac";

const list = (v: unknown) => (typeof v === "string" ? v.split("|").map((x) => x.trim()).filter(Boolean) : Array.isArray(v) ? v.map(String) : undefined);
const bool = (v: unknown) => (typeof v === "boolean" ? v : typeof v === "string" && v ? /^(1|true|yes|y)$/i.test(v) : undefined);

/** CSV row -> college input. programmes column: "B.Tech:Computer Science:UG:4 years; MBA:Management:PG:2 years". */
function fromCsv(r: Record<string, string>): Record<string, unknown> {
  const o: Record<string, unknown> = { ...r };
  for (const k of ["approvals", "highlights", "sources"]) if (k in o) o[k] = list(o[k]);
  for (const k of ["verified", "featured", "hidden"]) if (k in o) o[k] = bool(o[k]);
  if (typeof r.programmes === "string") {
    o.programmes = r.programmes.split(";").map((s) => s.trim()).filter(Boolean).map((s) => {
      const [name, dept, level, duration] = s.split(":").map((x) => x.trim());
      return { name, dept: dept || "General", level: level || "UG", duration: duration || null };
    });
  }
  for (const k of Object.keys(o)) if (o[k] === "") o[k] = undefined;
  if ("sortOrder" in o) o.sortOrder = o.sortOrder === undefined ? undefined : Number(o.sortOrder);
  return o;
}

/** Bulk import colleges from CSV text or a JSON array. mode "skip" ignores existing slugs, "update" overwrites them. dryRun validates only. */
export const POST = route(
  { auth: "admin", permission: { feature: "colleges", action: "create" },
    body: z.object({ format: z.enum(["csv", "json"]), data: z.union([z.string().max(900_000), z.array(z.record(z.string(), z.unknown())).max(500)]), mode: z.enum(["skip", "update"]).optional(), dryRun: z.boolean().optional() }) },
  async ({ body, admin, ip, requestId }) => {
    const mode = body.mode ?? "skip";
    if (mode === "update") requirePermission(admin, "all", "colleges", "edit");
    let raw: Record<string, unknown>[];
    try { raw = body.format === "csv" ? parseCsv(String(body.data)).map(fromCsv) : Array.isArray(body.data) ? body.data : (JSON.parse(String(body.data)) as Record<string, unknown>[]); }
    catch { throw badRequest("Could not read the file. Check the CSV/JSON format."); }
    if (!Array.isArray(raw) || !raw.length) throw badRequest("No rows found");
    if (raw.length > 500) throw badRequest("Import at most 500 colleges at a time");
    const result = { created: 0, updated: 0, skipped: 0, errors: [] as { row: number; message: string }[] };
    for (let i = 0; i < raw.length; i++) {
      const parsed = collegeCreate.safeParse(raw[i]);
      if (!parsed.success) { result.errors.push({ row: i + 1, message: parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ") }); continue; }
      const { programmes, slug, ...data } = parsed.data;
      const finalSlug = slugify(slug || data.name);
      const [existing] = await db.select({ id: colleges.id, deletedAt: colleges.deletedAt }).from(colleges).where(eq(colleges.slug, finalSlug)).limit(1);
      if (existing && mode === "skip") { result.skipped++; continue; }
      if (body.dryRun) { if (existing) result.updated++; else result.created++; continue; }
      await db.transaction(async (tx) => {
        let id: string;
        if (existing) { await tx.update(colleges).set({ ...data, deletedAt: null }).where(eq(colleges.id, existing.id)); id = existing.id; result.updated++; }
        else { [{ id }] = await tx.insert(colleges).values({ ...data, slug: finalSlug }).returning({ id: colleges.id }); result.created++; }
        if (programmes) await saveProgrammes(tx, id, programmes);
      });
    }
    if (!body.dryRun && (result.created || result.updated)) {
      await audit({ admin, ip, requestId }, { action: "college.import", entity: "college", after: { created: result.created, updated: result.updated, skipped: result.skipped, errors: result.errors.length, mode } });
      revalidateContent("colleges");
    }
    return { ...result, dryRun: !!body.dryRun };
  },
);
