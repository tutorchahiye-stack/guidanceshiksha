/**
 * Outbox: services append domain events here (registration_started, registration_submitted, payment_success, lead_created, draft_abandoned ...).
 * No worker consumes them yet; the automation phase will read `pending` rows to send email / WhatsApp.
 * Emitting never breaks the business operation (errors are logged) unless it runs inside the caller's transaction.
 */
import { db, type DbOrTx } from "../db/client";
import { outboxEvents } from "../db/schema";

export type OutboxType = "lead_created" | "draft_abandoned" | "registration_started" | "registration_submitted" | "payment_success" | (string & {});

export async function emitEvent(
  e: { siteId?: string | null; type: OutboxType; aggregateType?: string; aggregateId?: string; payload?: Record<string, unknown>; idempotencyKey?: string; runAt?: Date },
  d: DbOrTx = db,
): Promise<void> {
  const run = () => d.insert(outboxEvents).values({
    siteId: e.siteId ?? null, type: e.type, aggregateType: e.aggregateType ?? null, aggregateId: e.aggregateId ?? null,
    payload: e.payload ?? {}, idempotencyKey: e.idempotencyKey ?? null, ...(e.runAt ? { runAt: e.runAt } : {}),
  }).onConflictDoNothing();
  if (d !== db) { await run(); return; } // inside a transaction: let failures roll back with it
  try { await run(); } catch (err) { console.error("[outbox] emit failed:", e.type, err instanceof Error ? err.message : err); }
}
