/**
 * npm run db:reset: DESTROY all data and re-create + seed. Local PGlite: deletes ./.data/pglite.
 * Remote Postgres: drops schemas public + drizzle, and only when you pass --yes (never allowed in production).
 */
import { rmSync } from "node:fs";
import path from "node:path";
import { loadEnv } from "./_env";

async function main() {
  loadEnv();
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to reset a production database");
  if (process.env.DATABASE_URL) {
    if (!process.argv.includes("--yes")) throw new Error("DATABASE_URL is set: this will DROP ALL TABLES on that database. Re-run with --yes to confirm.");
    const { default: postgres } = await import("postgres");
    const sql = postgres((process.env.DIRECT_URL || process.env.DATABASE_URL) as string, { max: 1, prepare: false });
    try {
      await sql.unsafe("DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;");
    } finally { await sql.end(); }
  } else {
    const dir = process.env.PGLITE_DIR || ".data/pglite";
    if (!dir.startsWith("memory:")) rmSync(path.resolve(dir), { recursive: true, force: true });
  }
  const { migrateMain } = await import("./migrate");
  await migrateMain();
  const { seed } = await import("./seed");
  await seed();
  const { closeDb } = await import("../src/server/db/client");
  await closeDb();
}
main().catch((e) => { console.error("[reset] failed:", e instanceof Error ? e.message : e); process.exit(1); });
