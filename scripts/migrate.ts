/** npm run db:migrate: apply SQL migrations in ./drizzle to DIRECT_URL/DATABASE_URL, or to local PGlite. Idempotent. */
import { loadEnv } from "./_env";

export async function migrateMain(): Promise<void> {
  const { runMigrations, closeDb } = await import("../src/server/db/client");
  const mode = await runMigrations();
  if (mode === "postgres") {
    // Re-assert RLS deny-all so tables added after 0001 are covered too (idempotent).
    const { default: postgres } = await import("postgres");
    const sql = postgres((process.env.DIRECT_URL || process.env.DATABASE_URL) as string, { max: 1, prepare: false });
    try {
      await sql.unsafe(`DO $$ DECLARE r record; BEGIN FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' LOOP EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename); END LOOP; END $$;`);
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
