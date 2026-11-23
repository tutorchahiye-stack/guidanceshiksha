import "server-only";
import { db, type DbOrTx } from "../db/client";
import { auditLog } from "../db/schema";
import type { AdminSession } from "../rbac";

export type AuditInput = {
  action: string; // "lead.update", "application.status", "auth.login", ...
  entity?: string;
  entityId?: string;
  siteId?: string | null;
  before?: unknown;
  after?: unknown;
};
export type AuditActor =
  | { admin: AdminSession | null; ip?: string; userAgent?: string | null; requestId?: string }
  | { system: true };

const redact = (v: unknown): unknown =>
  v && typeof v === "object"
    ? JSON.parse(JSON.stringify(v, (k, val) => (/password|token|secret|hash|otp/i.test(k) ? "[redacted]" : val)))
    : v;

/**
 * Append an audit record. Pass the route ctx pieces: `await audit({ admin, ip, requestId }, { action, entity, entityId, before, after })`.
 * Sensitive keys (password/token/secret/hash/otp) are redacted. Never throws: audit failures are logged so they cannot break the request.
 */
export async function audit(actor: AuditActor, e: AuditInput, d: DbOrTx = db): Promise<void> {
  try {
    const a = "admin" in actor ? actor : null;
    await d.insert(auditLog).values({
      actorType: a ? (a.admin ? "admin" : "student") : "system",
      userId: a?.admin?.userId,
      userEmail: a?.admin?.email,
      siteId: e.siteId ?? null,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId,
      before: redact(e.before) ?? null,
      after: redact(e.after) ?? null,
      ip: a?.ip,
      userAgent: a?.userAgent?.slice(0, 300),
      requestId: a?.requestId,
    });
  } catch (err) {
    console.error("[audit] failed to write:", err instanceof Error ? err.message : err);
  }
}
