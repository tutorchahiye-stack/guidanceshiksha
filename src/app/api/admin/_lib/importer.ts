/**
 * Generic CSV / JSON import handler with dry-run preview and a per-row error report.
 * Each entity supplies parse (row -> validated data + natural key), find (existing id) and create/update.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "zod";
import { audit, badRequest, route } from "./deps";
import { parseCsv } from "./csvparse";
import { db, type Tx } from "@/server/db";
import type { Feature } from "@/server/db/enums";
import { requirePermission } from "@/server/rbac";
import { revalidateContent } from "@/server/content/revalidate";
import type { ContentEntity } from "@/server/content/tags";

export const importBody = z.object({
  format: z.enum(["csv", "json"]).default("csv"),
  data: z.union([z.string().max(1_000_000), z.array(z.record(z.string(), z.unknown())).max(5000)]),
  mode: z.enum(["skip", "update"]).optional(),
  dryRun: z.boolean().optional(),
});

export type Parsed = { key: string; label: string; data: any; warnings?: string[] };
export type ImportSpec<Ctx> = {
  feature: Feature; entity: string; tag: ContentEntity; max?: number;
  /** Load lookups once per request (geo maps, course index ...). */
  context?: () => Promise<Ctx>;
  /** Validate + normalise one raw row. Throw Error(message) for an invalid row. */
  parse: (raw: Record<string, unknown>, ctx: Ctx) => Promise<Parsed> | Parsed;
  find: (p: Parsed, ctx: Ctx) => Promise<string | undefined>;
  create: (tx: Tx, p: Parsed, ctx: Ctx) => Promise<void>;
  update: (tx: Tx, id: string, p: Parsed, ctx: Ctx) => Promise<void>;
};

export type ImportResult = {
  total: number; created: number; updated: number; skipped: number; dryRun: boolean;
  errors: { row: number; message: string }[]; warnings: { row: number; message: string }[];
  preview: { row: number; action: "create" | "update" | "skip"; label: string }[];
};

/** Row helpers for parse functions. */
export const S = (v: unknown): string | undefined => { const s = v === undefined || v === null ? "" : String(v).trim(); return s === "" ? undefined : s; };
export const B = (v: unknown): boolean | undefined => (typeof v === "boolean" ? v : S(v) === undefined ? undefined : /^(1|true|yes|y|on)$/i.test(S(v)!));
export const N = (v: unknown): number | undefined => { const s = S(v); if (s === undefined) return undefined; const n = Number(s.replace(/,/g, "")); if (Number.isNaN(n)) throw new Error(`"${s}" is not a number`); return n; };
export const L = (v: unknown): string[] | undefined => (Array.isArray(v) ? v.map(String).map((x) => x.trim()).filter(Boolean) : S(v) === undefined ? undefined : S(v)!.split("|").map((x) => x.trim()).filter(Boolean));
export const issues = (e: z.ZodError): string => e.issues.map((x) => `${x.path.join(".") || "row"}: ${x.message}`).join("; ");
/** Drop undefined entries so a blank CSV cell never overwrites an existing value on update. */
export const defined = <T extends Record<string, unknown>>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export function makeImportHandler<Ctx>(spec: ImportSpec<Ctx>) {
  return route(
    { auth: "admin", permission: { feature: spec.feature, action: "create" }, body: importBody },
    async ({ body, admin, ip, requestId }) => {
      const mode = body.mode ?? "skip";
      if (mode === "update") requirePermission(admin, "all", spec.feature, "edit");
      let raw: Record<string, unknown>[];
      try { raw = body.format === "csv" ? parseCsv(String(body.data)) : Array.isArray(body.data) ? body.data : (JSON.parse(String(body.data)) as Record<string, unknown>[]); }
      catch { throw badRequest("Could not read the file. Check the CSV/JSON format."); }
      if (!Array.isArray(raw) || !raw.length) throw badRequest("No rows found. The first line must be the column headings.");
      const max = spec.max ?? 2000;
      if (raw.length > max) throw badRequest(`Import at most ${max} rows at a time (this file has ${raw.length}). Split it into parts.`);
      const ctx = (spec.context ? await spec.context() : undefined) as Ctx;
      const res: ImportResult = { total: raw.length, created: 0, updated: 0, skipped: 0, dryRun: !!body.dryRun, errors: [], warnings: [], preview: [] };
      const seen = new Map<string, number>();
      for (let i = 0; i < raw.length; i++) {
        const row = i + 1;
        let p: Parsed;
        try { p = await spec.parse(raw[i], ctx); } catch (e) { res.errors.push({ row, message: e instanceof Error ? e.message : "Invalid row" }); continue; }
        const dupe = seen.get(p.key);
        if (dupe) { res.errors.push({ row, message: `Duplicate of row ${dupe} in this file (${p.label})` }); continue; }
        seen.set(p.key, row);
        for (const w of p.warnings ?? []) res.warnings.push({ row, message: w });
        try {
          const existing = await spec.find(p, ctx);
          const action: "create" | "update" | "skip" = existing ? (mode === "update" ? "update" : "skip") : "create";
          if (res.preview.length < 100) res.preview.push({ row, action, label: p.label });
          if (action === "skip") { res.skipped++; continue; }
          if (!body.dryRun) await db.transaction(async (tx) => { if (existing) await spec.update(tx, existing, p, ctx); else await spec.create(tx, p, ctx); });
          if (action === "update") res.updated++; else res.created++;
        } catch (e) {
          const m = e instanceof Error ? e.message : "";
          const code = (e as any)?.cause?.code ?? (e as any)?.code;
          res.errors.push({ row, message: code === "23505" ? `${p.label}: already exists (duplicate value)` : code === "23503" ? `${p.label}: points to a record that does not exist` : m && !/^Failed query/i.test(m) ? m : `${p.label}: could not be saved` });
        }
      }
      if (!body.dryRun && (res.created || res.updated)) {
        await audit({ admin, ip, requestId }, { action: `${spec.entity}.import`, entity: spec.entity, after: { created: res.created, updated: res.updated, skipped: res.skipped, errors: res.errors.length, mode } });
        revalidateContent(spec.tag);
      }
      return res;
    },
  );
}
