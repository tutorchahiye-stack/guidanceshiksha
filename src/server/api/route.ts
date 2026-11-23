/**
 * route(): the one wrapper every API route handler should use.
 *
 *   export const POST = route(
 *     { auth: "admin", permission: { feature: "leads", action: "create" }, body: z.object({ name: z.string() }) },
 *     async ({ body, admin, site, sites, db, requestId }) => { ... return { id }; },   // plain data => {ok:true,data}
 *   );
 *
 * It handles: request id + JSON log line, CSRF origin check (mutating methods), rate limiting, auth
 * (none | admin | student), RBAC (permission), site resolution, zod validation of body/query/params,
 * and uniform responses/errors:  { ok: true, data, meta? }  |  { ok: false, error: { code, message, details? }, requestId }.
 */
import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { db, dbReady, type Db } from "../db/client";
import type { Action, Feature } from "../db/enums";
import { assertSameOrigin } from "../auth/csrf";
import { getAdminSession } from "../auth/admin";
import { ADMIN_COOKIE, refreshedAdminCookie } from "../auth/session";
import { getStudentSession, type StudentSession } from "../auth/student";
import { resolveScopedSite, requirePermission, scopeSites, type AdminSession } from "../rbac";
import { getSiteById, getSiteByKey, resolveSite, type SiteRow } from "../services/sites";
import { ApiError, forbidden, toApiError, unauthorized } from "./errors";
import { assertRateLimit } from "./ratelimit";

// ---- response helpers --------------------------------------------------------------------------
export type ApiOk<T> = { ok: true; data: T; meta?: unknown };
export type ApiFail = { ok: false; error: { code: string; message: string; details?: unknown }; requestId?: string };
export type ApiResponse<T> = ApiOk<T> | ApiFail;

/** Wrap data with a custom status/meta/headers: `return new ApiResult(rows, { meta: pageMeta(...) })`. */
export class ApiResult<T> {
  constructor(public readonly data: T, public readonly opts: { status?: number; meta?: unknown; headers?: Record<string, string> } = {}) {}
}
export const created = <T>(data: T) => new ApiResult(data, { status: 201 });
export const paged = <T>(rows: T[], meta: unknown) => new ApiResult(rows, { meta });

export function json<T>(data: T, init: { status?: number; headers?: Record<string, string>; meta?: unknown } = {}): Response {
  const body: ApiOk<T> = { ok: true, data, ...(init.meta !== undefined ? { meta: init.meta } : {}) };
  return Response.json(body, { status: init.status ?? 200, headers: { "Cache-Control": "no-store", ...init.headers } });
}
export function jsonError(e: ApiError, requestId?: string): Response {
  const body: ApiFail = { ok: false, error: { code: e.code, message: e.message, ...(e.details !== undefined ? { details: e.details } : {}) }, requestId };
  return Response.json(body, { status: e.status, headers: { "Cache-Control": "no-store", ...e.headers, ...(requestId ? { "x-request-id": requestId } : {}) } });
}

// ---- config / context types --------------------------------------------------------------------
type AuthMode = "none" | "admin" | "student";
type Schema = z.ZodType;
type Out<S> = S extends Schema ? z.output<S> : undefined;

export type RouteConfig<Auth extends AuthMode, B, Q, P> = {
  /** Default "none" (public). "admin" requires a valid admin_session; "student" a student_session. */
  auth?: Auth;
  /** Admin only: required permission. Checked for the requested site (`?site=<key|id>`), else for "any permitted site" (ctx.sites). */
  permission?: { feature: Feature; action: Action };
  body?: B;
  query?: Q;
  params?: P;
  /** Per-IP limit; the key is namespaced by this label + client IP. */
  rateLimit?: { key: string; limit: number; windowSec: number; /** Deny (instead of allow) when the limiter store is down: set on login / OTP / reset routes. */ failClosed?: boolean };
  /** Origin check for POST/PUT/PATCH/DELETE (default true). Set false only for webhooks/cron (verify signatures yourself). */
  csrf?: boolean;
};

export type RouteCtx<Auth extends AuthMode, B, Q, P> = {
  req: NextRequest;
  db: Db;
  requestId: string;
  ip: string;
  body: Out<B>;
  query: Out<Q>;
  params: Out<P>;
  /** Public/student routes: the site resolved from host/x-site (never null). Admin routes: the `?site=` site or null. */
  site: Auth extends "admin" ? SiteRow | null : SiteRow;
  admin: Auth extends "admin" ? AdminSession : null;
  student: Auth extends "student" ? StudentSession : null;
  /** Admin: site ids permitted for `permission` (or all accessible). Others: [site.id]. */
  sites: string[];
};

type Handler<Auth extends AuthMode, B, Q, P, T> = (ctx: RouteCtx<Auth, B, Q, P>) => Promise<T | ApiResult<T> | Response> | T | ApiResult<T> | Response;
type NextCtx = { params: Promise<Record<string, string | string[]>> };

/** Client IP for rate limiting: platform-set headers first (Vercel / Cloudflare / proxy), generic x-forwarded-for first hop as fallback. */
export const clientIp = (req: Request): string => {
  const h = req.headers;
  const v = h.get("x-vercel-forwarded-for")?.split(",")[0].trim() || h.get("cf-connecting-ip") || h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim();
  return (v || "unknown").slice(0, 64);
};

function queryObject(req: NextRequest): Record<string, string | string[]> {
  const o: Record<string, string | string[]> = {};
  for (const [k, v] of req.nextUrl.searchParams) {
    const cur = o[k];
    o[k] = cur === undefined ? v : Array.isArray(cur) ? [...cur, v] : [cur, v];
  }
  return o;
}

async function parseBody(req: Request): Promise<unknown> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 1_000_000) throw new ApiError(400, "BAD_REQUEST", "Request body too large");
  const text = await req.text();
  if (text.length > 1_000_000) throw new ApiError(400, "BAD_REQUEST", "Request body too large"); // chunked bodies have no content-length
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw new ApiError(400, "BAD_REQUEST", "Body must be valid JSON"); }
}

export function route<Auth extends AuthMode = "none", B extends Schema | undefined = undefined, Q extends Schema | undefined = undefined, P extends Schema | undefined = undefined, T = unknown>(
  config: RouteConfig<Auth, B, Q, P>,
  fn: Handler<Auth, B, Q, P, T>,
): (req: NextRequest, ctx: NextCtx) => Promise<Response> {
  return async (req, nextCtx) => {
    const started = Date.now();
    const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
    let status = 500;
    let who = "-";
    try {
      await dbReady();
      const ip = clientIp(req);
      if (config.csrf !== false) assertSameOrigin(req);
      if (config.rateLimit) await assertRateLimit(`${config.rateLimit.key}:${ip}`, config.rateLimit);

      let admin: AdminSession | null = null;
      let student: StudentSession | null = null;
      let site: SiteRow | null = null;
      let sites: string[] = [];
      let refreshCookie: string | null = null;
      const auth = config.auth ?? "none";

      if (auth === "admin") {
        admin = await getAdminSession(req);
        if (!admin) throw unauthorized();
        who = `admin:${admin.userId}`;
        refreshCookie = await refreshedAdminCookie(req.cookies.get(ADMIN_COOKIE)?.value).catch(() => null);
        const want = req.nextUrl.searchParams.get("site") ?? req.headers.get("x-admin-site");
        const perm = config.permission;
        if (want) {
          const row = (await getSiteByKey(want)) ?? (await getSiteById(want));
          if (!row) throw new ApiError(404, "NOT_FOUND", "Unknown site");
          if (perm) resolveScopedSite(admin, row.id, perm.feature, perm.action);
          else if (!scopeSites(admin).includes(row.id)) throw forbidden("No access to this site");
          site = row;
          sites = [row.id];
        } else {
          sites = scopeSites(admin, perm?.feature, perm?.action);
          if (perm) requirePermission(admin, "all", perm.feature, perm.action);
          if (!sites.length) throw forbidden();
        }
      } else {
        site = await resolveSite(req);
        sites = [site.id];
        if (auth === "student") {
          student = await getStudentSession(req);
          if (!student) throw unauthorized("Please log in to continue");
          who = `student:${student.studentId}`;
        }
      }

      const [body, query, params] = await Promise.all([
        config.body ? parseBody(req).then((b) => config.body!.parse(b)) : undefined,
        config.query ? config.query.parse(queryObject(req)) : undefined,
        config.params ? nextCtx.params.then((p) => config.params!.parse(p)) : undefined,
      ]);

      const ctx = { req, db, requestId, ip, body, query, params, site, admin, student, sites } as unknown as RouteCtx<Auth, B, Q, P>;
      const out = await fn(ctx);
      if (out instanceof Response) { status = out.status; out.headers.set("x-request-id", requestId); if (refreshCookie && !out.headers.has("set-cookie")) out.headers.append("Set-Cookie", refreshCookie); return out; }
      const res = out instanceof ApiResult ? json(out.data, { status: out.opts.status, meta: out.opts.meta, headers: out.opts.headers }) : json(out);
      status = res.status;
      res.headers.set("x-request-id", requestId);
      if (refreshCookie && !res.headers.has("set-cookie")) res.headers.append("Set-Cookie", refreshCookie);
      return res;
    } catch (e) {
      const err = toApiError(e);
      status = err.status;
      if (err.status === 500) console.error(JSON.stringify({ level: "error", requestId, path: req.nextUrl.pathname, error: e instanceof Error ? { message: e.message, stack: e.stack } : String(e) }));
      return jsonError(err, requestId);
    } finally {
      console.log(JSON.stringify({ level: "info", requestId, method: req.method, path: req.nextUrl.pathname, status, ms: Date.now() - started, who }));
    }
  };
}

/** Alias: `handler` and `route` are the same function. */
export const handler = route;
