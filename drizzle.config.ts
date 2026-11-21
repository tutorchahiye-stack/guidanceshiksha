import { defineConfig } from "drizzle-kit";

// Generation needs no DB. `drizzle-kit migrate/studio` would use DIRECT_URL (non-pooled); the app runs
// migrations through `npm run db:migrate` (scripts/migrate.ts), which also supports local PGlite.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "postgres://localhost:5432/postgres" },
  strict: true,
  verbose: true,
});
