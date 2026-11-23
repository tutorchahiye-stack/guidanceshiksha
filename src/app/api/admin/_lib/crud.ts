/**
 * Generic admin CRUD built on route(): list / create / get / update / delete / bulk for one table.
 * Every handler enforces auth:'admin' + permission, site scoping (site_id IN ctx.sites, NULL = shared rows),
 * soft delete where the table has deleted_at, an audit entry per mutation and cache revalidation for the public site.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, inArray, isNull, type AnyColumn, type SQL } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, created, csvResponse, toCsv, type CsvColumn, listQuery, notFound, orderBy, pageMeta, pageWindow, paged, route, searchAny, where } from "./deps";
import { requirePermissionOrThrow } from "./deps";
import { db, count, type Tx } from "@/server/db";
import type { Feature } from "@/server/db/enums";
import { can, type AdminSession } from "@/server/rbac";
import { revalidateContent } from "@/server/content/revalidate";
import type { ContentEntity } from "@/server/content/tags";
import { assertRowAccess, idList, idParams, resolveWriteSite, siteCond, siteKeyMap, qs } from "./util";

export type CrudCfg = {
  /** URL segment + audit entity name. */
  entity: string;
  table: any;
  feature: Feature;
  scoped: boolean;
  /** site_id may be NULL = shown on all sites. */
  nullableSite?: boolean;
  soft: boolean;
  search: AnyColumn[];
  sorts: Record<string, AnyColumn>;
  defaultSort: string;
  filters?: Record<string, AnyColumn>;
  boolFilters?: Record<string, AnyColumn>;
  /** Zod object for create (no .default(): DB defaults apply). Update = partial of it. */
  create: z.ZodObject<any>;
  bulkFields?: string[];
  /** Public-site cache entity to revalidate. */
  tag: ContentEntity;
  /** Fields that need another permission (e.g. SEO): silently dropped when missing. */
  guarded?: { feature: Feature; fields: string[] };
  prepare?: (data: any, c: { admin: AdminSession; existing?: any }) => any | Promise<any>;
  extraGet?: (row: any) => Promise<Record<string, unknown>>;
  /** Extra list/export filter built from the raw query (e.g. EXISTS sub-queries). */
  extraWhere?: (q: Record<string, unknown>) => SQL | undefined | Promise<SQL | undefined>;
  /** CSV export (GET .../export, permission feature:export). `example` is shown by ?template=1. */
  csv?: { filename: string; columns: (CsvColumn<any> & { example?: string })[]; enrich?: (rows: any[]) => Promise<any[]> };
  afterWrite?: (tx: Tx, row: any, data: any) => Promise<void>;
};

type Ctx = { params: Promise<Record<string, string | string[]>> };
type H = (req: any, ctx: Ctx) => Promise<Response>;
export type CrudHandlers = { list: H; create: H; get: H; update: H; remove: H; bulk: H; export: H };

const listQ = listQuery.catchall(z.any());

export function makeCrud(cfg: CrudCfg): CrudHandlers {
  const t = cfg.table;
  const createBody: z.ZodObject<any> = cfg.scoped ? cfg.create.extend({ siteKey: z.string().max(32).nullable().optional() }) : cfg.create;
  const updateBody = cfg.create.partial();
  const out = (row: any, keys: Map<string, string>) => {
    if (!row) return row;
    return cfg.scoped ? { ...row, siteKey: row.siteId ? keys.get(row.siteId) ?? null : null } : row;
  };
  const guard = (data: any, admin: AdminSession, siteId: string | null) => {
    if (!cfg.guarded) return;
    const ok = siteId ? can(admin, siteId, cfg.guarded.feature, "edit") : can(admin, "all", cfg.guarded.feature, "edit");
    if (!ok) for (const f of cfg.guarded.fields) delete data[f];
  };
  const live = (id: string) => and(eq(t.id, id), cfg.soft ? isNull(t.deletedAt) : undefined);
  const withExtra = async (row: any) => ({ ...row, ...(cfg.extraGet ? await cfg.extraGet(row) : {}) });

  const buildWhere = async (q: Record<string, unknown>, sites: string[]) => where(
    cfg.scoped ? siteCond(t.siteId, sites, !!cfg.nullableSite) : undefined,
    cfg.soft ? isNull(t.deletedAt) : undefined,
    searchAny(cfg.search, q.q as string | undefined),
    ...Object.entries(cfg.filters ?? {}).map(([k, col]) => (qs(q[k]) ? eq(col, qs(q[k])!) : undefined)),
    ...Object.entries(cfg.boolFilters ?? {}).map(([k, col]) => (qs(q[k]) ? eq(col, qs(q[k]) === "true") : undefined)),
    await cfg.extraWhere?.(q),
  );

  const list = route({ auth: "admin", permission: { feature: cfg.feature, action: "view" }, query: listQ }, async ({ query, sites }) => {
    const q = query as Record<string, unknown> & z.output<typeof listQuery>;
    const w = await buildWhere(q, sites);
    const [{ n }] = await db.select({ n: count() }).from(t).where(w);
    const rows = await db.select().from(t).where(w)
      .orderBy(orderBy(cfg.sorts, q.sort, q.order, cfg.sorts[cfg.defaultSort]))
      .limit(pageWindow(q).limit).offset(pageWindow(q).offset);
    const keys = await siteKeyMap();
    return paged(rows.map((r: any) => out(r, keys)), pageMeta(q, n));
  });

  const exportH = route({ auth: "admin", permission: { feature: cfg.feature, action: "export" }, query: listQ, rateLimit: { key: "admin-export", limit: 30, windowSec: 600 } }, async ({ query, sites, admin, ip, requestId }) => {
    if (!cfg.csv) throw notFound("Export is not available for this resource");
    const q = query as Record<string, unknown> & z.output<typeof listQuery>;
    if (qs(q.template)) return csvResponse(`${cfg.csv.filename}-template.csv`, toCsv([{}], cfg.csv.columns.map((c) => ({ header: c.header, value: () => c.example ?? "" }))));
    let rows: any[] = await db.select().from(t).where(await buildWhere(q, sites)).orderBy(orderBy(cfg.sorts, q.sort, q.order, cfg.sorts[cfg.defaultSort])).limit(20000);
    if (cfg.csv.enrich) rows = await cfg.csv.enrich(rows);
    await audit({ admin, ip, requestId }, { action: `${cfg.entity}.export`, entity: cfg.entity, after: { rows: rows.length } });
    return csvResponse(`${cfg.csv.filename}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, cfg.csv.columns));
  });

  const get = route({ auth: "admin", permission: { feature: cfg.feature, action: "view" }, params: idParams }, async ({ params, sites }) => {
    const [row] = await db.select().from(t).where(live(params.id)).limit(1);
    if (!row || (cfg.scoped && !(row.siteId ? sites.includes(row.siteId) : cfg.nullableSite))) throw notFound();
    return out(await withExtra(row), await siteKeyMap());
  });

  const createH = route({ auth: "admin", permission: { feature: cfg.feature, action: "create" }, body: createBody }, async ({ body, admin, site, ip, requestId }) => {
    const data: any = { ...(body as any) };
    let siteId: string | null = null;
    let siteKey: string | null = null;
    if (cfg.scoped) {
      const w = await resolveWriteSite(admin, cfg.feature, "create", data.siteKey === undefined ? (site?.key ?? undefined) : data.siteKey, !!cfg.nullableSite);
      siteId = w.id; siteKey = w.key;
      data.siteId = siteId;
      delete data.siteKey;
    }
    guard(data, admin, siteId);
    const prepared = cfg.prepare ? await cfg.prepare(data, { admin }) : data;
    const row = await db.transaction(async (tx) => {
      const [r] = (await (tx as any).insert(t).values(prepared).returning()) as any[];
      if (cfg.afterWrite) await cfg.afterWrite(tx, r, data);
      return r;
    });
    await audit({ admin, ip, requestId }, { action: `${cfg.entity}.create`, entity: cfg.entity, entityId: row.id, siteId, after: row });
    revalidateContent(cfg.tag, siteKey);
    return created(out(await withExtra(row), await siteKeyMap()));
  });

  const update = route({ auth: "admin", permission: { feature: cfg.feature, action: "edit" }, params: idParams, body: updateBody }, async ({ params, body, admin, ip, requestId }) => {
    const [before] = await db.select().from(t).where(live(params.id)).limit(1);
    if (!before) throw notFound();
    if (cfg.scoped) await assertRowAccess(admin, before.siteId, cfg.feature, "edit");
    else requirePermissionOrThrow(admin, cfg.feature, "edit");
    const data: any = { ...(body as any) };
    guard(data, admin, cfg.scoped ? before.siteId : null);
    const prepared = cfg.prepare ? await cfg.prepare(data, { admin, existing: before }) : data;
    const row = await db.transaction(async (tx) => {
      const [r] = (Object.keys(prepared).length ? await (tx as any).update(t).set(prepared).where(eq(t.id, params.id)).returning() : [before]) as any[];
      if (cfg.afterWrite) await cfg.afterWrite(tx, r, data);
      return r;
    });
    const keys = await siteKeyMap();
    const siteKey = cfg.scoped && row.siteId ? keys.get(row.siteId) ?? null : null;
    await audit({ admin, ip, requestId }, { action: `${cfg.entity}.update`, entity: cfg.entity, entityId: row.id, siteId: cfg.scoped ? row.siteId : null, before, after: row });
    revalidateContent(cfg.tag, siteKey);
    return out(await withExtra(row), keys);
  });

  const remove = route({ auth: "admin", permission: { feature: cfg.feature, action: "delete" }, params: idParams }, async ({ params, admin, ip, requestId }) => {
    const [before] = await db.select().from(t).where(live(params.id)).limit(1);
    if (!before) throw notFound();
    if (cfg.scoped) await assertRowAccess(admin, before.siteId, cfg.feature, "delete");
    else requirePermissionOrThrow(admin, cfg.feature, "delete");
    if (cfg.soft) await db.update(t).set({ deletedAt: new Date() }).where(eq(t.id, params.id));
    else await db.delete(t).where(eq(t.id, params.id));
    const keys = await siteKeyMap();
    await audit({ admin, ip, requestId }, { action: `${cfg.entity}.delete`, entity: cfg.entity, entityId: params.id, siteId: cfg.scoped ? before.siteId : null, before });
    revalidateContent(cfg.tag, cfg.scoped && before.siteId ? keys.get(before.siteId) ?? null : null);
    return { id: params.id, deleted: true };
  });

  const bulkBody = z.object({
    ids: idList,
    action: z.enum(["delete", "update"]),
    patch: z.record(z.string(), z.union([z.boolean(), z.string().max(200), z.number(), z.null()])).optional(),
  });
  const bulk = route({ auth: "admin", permission: { feature: cfg.feature, action: "edit" }, body: bulkBody }, async ({ body, admin, ip, requestId }) => {
    if (body.action === "delete") requirePermissionOrThrow(admin, cfg.feature, "delete");
    const patch: Record<string, unknown> = {};
    if (body.action === "update") {
      const allowed = new Set(cfg.bulkFields ?? []);
      for (const [k, v] of Object.entries(body.patch ?? {})) {
        if (!allowed.has(k)) throw badRequest(`Field "${k}" cannot be changed in bulk`);
        patch[k] = v;
      }
      if (!Object.keys(patch).length) throw badRequest("Nothing to update");
    }
    const rows: any[] = await db.select().from(t).where(and(inArray(t.id, body.ids), cfg.soft ? isNull(t.deletedAt) : undefined));
    const keys = await siteKeyMap();
    const tags = new Set<string | null>();
    const ok: string[] = [];
    for (const r of rows) {
      if (cfg.scoped) await assertRowAccess(admin, r.siteId, cfg.feature, body.action === "delete" ? "delete" : "edit");
      ok.push(r.id);
      tags.add(cfg.scoped && r.siteId ? keys.get(r.siteId) ?? null : null);
    }
    if (ok.length) {
      if (body.action === "delete") {
        if (cfg.soft) await db.update(t).set({ deletedAt: new Date() }).where(inArray(t.id, ok));
        else await db.delete(t).where(inArray(t.id, ok));
      } else await db.update(t).set(patch).where(inArray(t.id, ok));
    }
    await audit({ admin, ip, requestId }, { action: `${cfg.entity}.bulk_${body.action}`, entity: cfg.entity, entityId: ok.join(",").slice(0, 200), after: { count: ok.length, patch } });
    for (const k of tags) revalidateContent(cfg.tag, k);
    return { affected: ok.length, requested: body.ids.length };
  });

  return { list, create: createH, get, update, remove, bulk, export: exportH };
}

/** Dispatch a dynamic `[entity]` route to the matching CRUD handler set. */
export async function dispatch(reg: Record<string, CrudHandlers>, op: keyof CrudHandlers, req: any, ctx: Ctx): Promise<Response> {
  const { entity } = await ctx.params;
  const h = reg[String(entity)];
  if (!h) return Response.json({ ok: false, error: { code: "NOT_FOUND", message: "Unknown resource" } }, { status: 404 });
  return h[op](req, ctx);
}
