/** Shared helpers for the import scripts: polite cached fetching, CLI flags, slugs, import-run bookkeeping. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const USER_AGENT = "GuidanceShikshaImporter/1.0 (admissions data import; polite, cached)";
export const IMPORT_DIR = path.resolve(".data", "imports"); // gitignored

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function flag(name: string): string | boolean | undefined {
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === `--${name}`) return a[i + 1] && !a[i + 1].startsWith("--") ? a[i + 1] : true;
    if (a[i].startsWith(`--${name}=`)) return a[i].slice(name.length + 3);
  }
  return undefined;
}

export const slugify = (s: string): string =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Lower-case alphanumeric key used to dedupe names across sources ("The Maharaja Surajmal Inst." ~ "maharaja surajmal inst"). */
export const nameKey = (s: string): string =>
  s.toLowerCase().replace(/&/g, " and ").replace(/\b(the|of|and|for|in)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

export const chunk = <T,>(a: T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export type Fetched = { file: string; bytes: Buffer; url: string; fetchedAt: Date; sha256: string; fromCache: boolean };

/**
 * GET `url` with retries + backoff, a fixed delay after every network call and an on-disk cache in .data/imports/<name>.
 * Cached copies are reused unless `--refresh` is passed (so re-runs are offline-safe and polite).
 */
export async function fetchCached(url: string, name: string, opts: { delayMs?: number; retries?: number; timeoutMs?: number } = {}): Promise<Fetched> {
  const file = path.join(IMPORT_DIR, name);
  const metaFile = `${file}.meta.json`;
  mkdirSync(path.dirname(file), { recursive: true });
  if (existsSync(file) && existsSync(metaFile) && !flag("refresh")) {
    const meta = JSON.parse(readFileSync(metaFile, "utf8")) as { fetchedAt: string; sha256: string };
    return { file, bytes: readFileSync(file), url, fetchedAt: new Date(meta.fetchedAt), sha256: meta.sha256, fromCache: true };
  }
  const retries = opts.retries ?? 3;
  let lastErr: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": USER_AGENT, accept: "*/*" }, signal: AbortSignal.timeout(opts.timeoutMs ?? 120_000), redirect: "follow" });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const bytes = Buffer.from(await res.arrayBuffer());
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const fetchedAt = new Date();
      writeFileSync(file, bytes);
      writeFileSync(metaFile, JSON.stringify({ url, fetchedAt: fetchedAt.toISOString(), sha256, bytes: bytes.length }, null, 2));
      await sleep(opts.delayMs ?? 1500);
      return { file, bytes, url, fetchedAt, sha256, fromCache: false };
    } catch (e) {
      lastErr = e;
      console.warn(`[fetch] attempt ${attempt}/${retries} failed: ${e instanceof Error ? e.message : e}`);
      await sleep(2000 * attempt);
    }
  }
  throw new Error(`could not fetch ${url}: ${lastErr instanceof Error ? lastErr.message : lastErr}`);
}

/** Open an import_runs row; call `finish` with stats (status "partial" when gaps were recorded). */
export async function startRun(source: string, version: string | null, sourceUrl: string, checksum?: string) {
  const { db } = await import("../../src/server/db/client");
  const { importRuns } = await import("../../src/server/db/schema");
  const { eq } = await import("drizzle-orm");
  const [run] = await db.insert(importRuns).values({ source, version, sourceUrl, checksum: checksum ?? null, triggeredBy: process.env.USERNAME || process.env.USER || "cli" }).returning();
  return {
    id: run.id,
    async finish(stats: Record<string, unknown>, status: "success" | "partial" | "failed" = "success", notes?: string) {
      await db.update(importRuns).set({ finishedAt: new Date(), status, stats, notes: notes ?? null }).where(eq(importRuns.id, run.id));
    },
  };
}
