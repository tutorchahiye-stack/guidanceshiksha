/** npm run db:migrate: apply SQL migrations in ./drizzle to DIRECT_URL/DATABASE_URL, or to local PGlite. Idempotent. */
import path from "node:path";
import { loadEnv } from "./_env";

export async function migrateMain(): Promise<void> {
  const { runMigrations, closeDb } = await import("../src/server/db/client");
  const mode = await runMigrations();
  if (mode === "postgres") {
    // Re-assert the lock-down (RLS on every table + revokes) so tables added after 0005 are covered too. Idempotent.
    const { readFileSync } = await import("node:fs");
    const file = readFileSync(path.join(process.cwd(), "drizzle", "0005_rls_lockdown.sql"), "utf8");
    const { default: postgres } = await import("postgres");
    const sql = postgres((process.env.DIRECT_URL || process.env.DATABASE_URL) as string, { max: 1, prepare: false });
    try {
      for (const stmt of file.split("--> statement-breakpoint")) await sql.unsafe(stmt);
    } finally {
      await sql.end();
    }
  }
  console.log(`[migrate] done (${mode})`);
  await closeDb();
}

if (require.main === module) {
  loadEnv();
  migrateMain().catch((e) => { console.error("[migrate] failed:", e); process.exit(1); });
}
