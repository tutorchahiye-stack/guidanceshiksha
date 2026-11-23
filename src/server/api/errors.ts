import "server-only";
import { ZodError } from "zod";

export type ApiErrorCode = "BAD_REQUEST" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "RATE_LIMITED" | "INTERNAL";

const STATUS_CODE: Record<number, ApiErrorCode> = { 400: "BAD_REQUEST", 401: "UNAUTHORIZED", 403: "FORBIDDEN", 404: "NOT_FOUND", 409: "CONFLICT", 429: "RATE_LIMITED", 500: "INTERNAL" };

/** Throw from anywhere inside a route()/handler() body; it is mapped to the right HTTP status + {ok:false,error}. */
export class ApiError extends Error {
  constructor(
    public readonly status: 400 | 401 | 403 | 404 | 409 | 429 | 500,
    public readonly code: ApiErrorCode = STATUS_CODE[status] ?? "INTERNAL",
    message?: string,
    public readonly details?: unknown,
    public readonly headers?: Record<string, string>,
  ) {
    super(message ?? code);
    this.name = "ApiError";
  }
}

export const badRequest = (msg = "Bad request", details?: unknown) => new ApiError(400, "BAD_REQUEST", msg, details);
export const unauthorized = (msg = "Authentication required") => new ApiError(401, "UNAUTHORIZED", msg);
export const forbidden = (msg = "You do not have permission to do this") => new ApiError(403, "FORBIDDEN", msg);
export const notFound = (msg = "Not found") => new ApiError(404, "NOT_FOUND", msg);
export const conflict = (msg = "Conflict", details?: unknown) => new ApiError(409, "CONFLICT", msg, details);
export const tooMany = (retryAfterSec: number, msg = "Too many requests, please try again later") =>
  new ApiError(429, "RATE_LIMITED", msg, { retryAfterSec }, { "Retry-After": String(retryAfterSec) });

type PgLike = { code?: string; constraint_name?: string; constraint?: string; cause?: unknown };

/** Normalise any thrown value into an ApiError. Unknown errors become opaque 500s (details never leak). */
export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (e instanceof ZodError) {
    return badRequest("Validation failed", e.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  }
  const pg = (e && typeof e === "object" ? ((e as PgLike).cause && typeof (e as PgLike).cause === "object" ? (e as PgLike).cause : e) : null) as PgLike | null;
  if (pg?.code === "23505") return conflict("A record with these details already exists", { constraint: pg.constraint_name ?? pg.constraint });
  if (pg?.code === "23503") return conflict("This record is referenced by, or references, another record");
  if (pg?.code === "22P02") return badRequest("Invalid identifier");
  return new ApiError(500, "INTERNAL", "Something went wrong");
}
