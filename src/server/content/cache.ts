import { unstable_cache } from "next/cache";

/** Default freshness: admin edits call revalidateTag so this is only the safety net. */
export const REVALIDATE_SECONDS = 3600;

const NO_CONTEXT = /incrementalCache missing|static generation store|workStore|Invariant/i;

/**
 * unstable_cache with a graceful path for non-Next contexts (scripts, tests): if there is no incremental cache the
 * loader just runs uncached. Loader errors are NOT swallowed (callers decide the fallback).
 * Return only JSON-serialisable data from `fn` (dates as ISO strings).
 */
export async function cached<T>(keyParts: string[], fn: () => Promise<T>, opts: { tags: string[]; revalidate?: number }): Promise<T> {
  // No database reads during `next build` (see orFallback); every caller handles a rejection by using its static fallback.
  if (process.env.NEXT_PHASE === "phase-production-build" && !process.env.BUILD_USE_DB) throw new Error("database reads are skipped during next build");
  let ran = false;
  const wrapped = async () => { ran = true; return fn(); };
  try {
    return await unstable_cache(wrapped, ["content", ...keyParts], { tags: opts.tags, revalidate: opts.revalidate ?? REVALIDATE_SECONDS })();
  } catch (e) {
    if (!ran && NO_CONTEXT.test(e instanceof Error ? e.message : String(e))) return fn();
    throw e;
  }
}

/** Short ISR window used while the database is unreachable (see markDegraded). */
export const DEGRADED_REVALIDATE_SECONDS = 60;

/**
 * Called when a loader FAILED and the static fallback is rendered. A static/ISR page that rendered from the fallback must not
 * be served for the normal window (e.g. a build where the DB was unreachable would otherwise bake stale static data for an hour):
 * touching a (unique-key, so always a MISS) unstable_cache entry with a short `revalidate` lowers the enclosing page's revalidate to DEGRADED_REVALIDATE_SECONDS,
 * so the page is regenerated on a later request once the DB is back. No-op outside a Next render.
 */
export async function markDegraded(): Promise<void> {
  try {
    await unstable_cache(async () => 1, ["content", "db-degraded", Math.random().toString(36).slice(2)], { revalidate: DEGRADED_REVALIDATE_SECONDS })();
  } catch { /* not in a Next render context */ }
}

/**
 * Run a DB loader; on error, or when it returns null (= "no rows, use the static data"), return `fallback()`.
 * The public site must keep rendering when the database is empty or unreachable.
 */
export async function orFallback<T>(label: string, load: () => Promise<T | null>, fallback: () => T | Promise<T>): Promise<T> {
  // During `next build` do not touch the database: the build machine is far from the DB region (Vercel builds in the US, the DB is in
  // Mumbai) and hundreds of pages would queue on a tiny pool and hit the 60s per-page limit. Pages prerender from the static data and
  // are regenerated from the DB shortly after the first request (markDegraded -> 60s ISR window). Set BUILD_USE_DB=1 to force DB reads.
  if (process.env.NEXT_PHASE === "phase-production-build" && !process.env.BUILD_USE_DB) {
    await markDegraded();
    return fallback();
  }
  try {
    const v = await load();
    if (v !== null && v !== undefined) return v;
  } catch (e) {
    console.warn(`[content:${label}] database unavailable, using static data:`, e instanceof Error ? e.message : e);
    await markDegraded();
  }
  return fallback();
}
