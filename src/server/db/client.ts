import "server-only";
/**
 * Database client.
 *  - DATABASE_URL set  -> postgres-js (Supabase pooler friendly: prepare:false, small pool).
 *  - otherwise         -> PGlite (embedded Postgres) persisted at ./.data/pglite (override with PGLITE_DIR,
 *                         "memory://" for tests). Zero infrastructure; migrations auto-apply via dbReady().
 * Both expose the same drizzle `Db` type and the same schema.
 */
import { mkdirSync } from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import postgres from "postgres";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { env } from "../env";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
/** Argument type of `db.transaction(async (tx) => ...)` callbacks. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Anything you can run queries on: the db or a transaction. */
export type DbOrTx = Db | Tx;

type Closable = { close: () => Promise<void> };
type State = { db: Db; mode: "postgres" | "pglite"; close: () => Promise<void>; ready?: Promise<void> };

const g = globalThis as unknown as { __bmgiDb?: State };

/** Load a module without letting bundlers (webpack/turbopack) trace it: PGlite is dev-only and must not be bundled. */
function loadOptional<T>(id: string): T {
  // Computed property access keeps webpack's static `module.createRequire` rewriting from replacing this with `undefined`.
  const makeRequire = (nodeModule as unknown as Record<string, (f: string) => (id: string) => unknown>)["create" + "Require"];
  return makeRequire(path.join(process.cwd(), "noop.js"))(id) as T;
}

export const migrationsFolder = (): string => path.join(process.cwd(), "drizzle");

function create(): State {
  const url = env.databaseUrl;
  if (url) {
    const client = postgres(url, {
      prepare: false, // required for Supabase transaction pooler (pgbouncer)
      max: process.env.VERCEL ? 1 : 10, // one connection per lambda instance
      idle_timeout: 20,
      connect_timeout: 15,
    });
    return { db: drizzlePostgres(client, { schema }) as unknown as Db, mode: "postgres", close: () => client.end() };
  }
  const dir = env.pgliteDir;
  if (!dir.startsWith("memory:")) mkdirSync(path.resolve(dir), { recursive: true });
  const { PGlite } = loadOptional<{ PGlite: new (dir?: string) => Closable }>("@electric-sql/pglite");
  const pg = drizzleFactory("drizzle-orm/pglite", new PGlite(dir.startsWith("memory:") ? undefined : path.resolve(dir)));
  const state: State = { db: pg as unknown as Db, mode: "pglite", close: () => (pg as unknown as { $client: Closable }).$client.close() };
  state.ready = (async () => {
    const { migrate } = loadOptional<{ migrate: (db: unknown, cfg: { migrationsFolder: string }) => Promise<void> }>("drizzle-orm/pglite/migrator");
    await migrate(pg, { migrationsFolder: migrationsFolder() });
  })();
  return state;
}

function drizzleFactory(mod: string, client: unknown): unknown {
  const { drizzle } = loadOptional<{ drizzle: (c: unknown, cfg: { schema: typeof schema }) => unknown }>(mod);
  return drizzle(client, { schema });
}

function state(): State {
  return (g.__bmgiDb ??= create());
}

/** Lazily-created singleton (survives Next.js hot reload). */
export const db: Db = new Proxy({} as Db, {
  get(_t, prop) {
    const real = state().db as unknown as Record<string | symbol, unknown>;
    const v = real[prop];
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(real) : v;
  },
});

/** "postgres" (DATABASE_URL) or "pglite" (local embedded). */
export const dbMode = (): "postgres" | "pglite" => state().mode;

/** Await once before the first query. No-op on Postgres; applies pending migrations on PGlite. */
export async function dbReady(): Promise<void> {
  await state().ready;
}

/** Apply migrations explicitly (db:migrate script). Uses DIRECT_URL (non-pooled) when present. */
export async function runMigrations(): Promise<"postgres" | "pglite"> {
  if (env.databaseUrl) {
    const url = env.directUrl as string;
    const client = postgres(url, { max: 1, prepare: false });
    try {
      await migratePostgres(drizzlePostgres(client), { migrationsFolder: migrationsFolder() });
    } finally {
      await client.end();
    }
    return "postgres";
  }
  await dbReady();
  return "pglite";
}

export async function closeDb(): Promise<void> {
  const s = g.__bmgiDb;
  if (s) {
    g.__bmgiDb = undefined;
    await s.close();
  }
}

export { schema };
