import { unstable_cache } from "next/cache";

/** Default freshness: admin edits call revalidateTag so this is only the safety net. */
export const REVALIDATE_SECONDS = 600;

const NO_CONTEXT = /incrementalCache missing|static generation store|workStore|Invariant/i;

/**
 * unstable_cache with a graceful path for non-Next contexts (scripts, tests): if there is no incremental cache the
 * loader just runs uncached. Loader errors are NOT swallowed (callers decide the fallback).
 * Return only JSON-serialisable data from `fn` (dates as ISO strings).
 */
export async function cached<T>(keyParts: string[], fn: () => Promise<T>, opts: { tags: string[]; revalidate?: number }): Promise<T> {
  let ran = false;
  const wrapped = async () => { ran = true; return fn(); };
  try {
    return await unstable_cache(wrapped, ["content", ...keyParts], { tags: opts.tags, revalidate: opts.revalidate ?? REVALIDATE_SECONDS })();
  } catch (e) {
    if (!ran && NO_CONTEXT.test(e instanceof Error ? e.message : String(e))) return fn();
    throw e;
  }
}

/**
 * Run a DB loader; on error, or when it returns null (= "no rows, use the static data"), return `fallback()`.
 * The public site must keep rendering when the database is empty or unreachable.
 */
export async function orFallback<T>(label: string, load: () => Promise<T | null>, fallback: () => T | Promise<T>): Promise<T> {
  try {
    const v = await load();
    if (v !== null && v !== undefined) return v;
  } catch (e) {
    console.warn(`[content:${label}] database unavailable, using static data:`, e instanceof Error ? e.message : e);
  }
  return fallback();
}
