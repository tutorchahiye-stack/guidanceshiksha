-- Use this if the big script (docs/supabase-rls.sql) gives "upstream timeout" in the Supabase SQL editor.
-- Run PART A first (instant, no table locks). It already stops the public API (anon / authenticated) from reading anything.
-- Then run PART B (turns RLS on table by table, never waits more than 3 seconds for a lock; run it again until it prints no "skipped" lines).
-- Do NOT run docs/supabase-rls.sql and drizzle/0004 (trigram indexes) in the editor in one go: index builds are slow, run 0004 later from `npm run db:migrate`.

-- PART A -------------------------------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;

-- PART B -------------------------------------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  SET LOCAL lock_timeout = '3s';
  FOR r IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity LOOP
    BEGIN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.relname);
    EXCEPTION WHEN lock_not_available THEN
      RAISE NOTICE 'skipped % (busy), run PART B again', r.relname;
    END;
  END LOOP;
END $$;

-- CHECK: should return no rows once everything is done
SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity;
