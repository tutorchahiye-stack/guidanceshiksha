-- Paste into Supabase Dashboard > SQL Editor > Run. Same content as drizzle/0005_rls_lockdown.sql (safe to run any number of times).
-- Statement separators below are comments only; the editor runs the whole script.
-- 0005: Supabase lock-down. Row Level Security ON for every table in schema public, NO policies for anon/authenticated
-- (= deny by default), all privileges revoked from the public API roles, future objects locked too.
--
-- The app connects ONLY from the server, as the table owner (postgres / service role), which bypasses RLS: nothing changes for it.
-- We deliberately do NOT use FORCE ROW LEVEL SECURITY (it would apply RLS to the owner role the app uses).
-- Everything role-specific is guarded, so this file is a harmless no-op for the roles on local PGlite (no anon/authenticated there).
-- Idempotent. Same SQL is available for pasting into the Supabase SQL editor: docs/supabase-rls.sql
--
-- 1) RLS on every table the schema defines (explicit list, fails loudly on typos) ...
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'sites',
    'admin_users',
    'roles',
    'role_permissions',
    'user_site_roles',
    'students',
    'student_site_profiles',
    'applications',
    'application_documents',
    'payments',
    'leads',
    'lead_notes',
    'colleges',
    'college_programmes',
    'departments',
    'courses',
    'ipu_programme_codes',
    'course_categories',
    'exams',
    'exam_courses',
    'college_exams',
    'notices',
    'posts',
    'faqs',
    'downloads',
    'testimonials',
    'banners',
    'partner_institutes',
    'site_settings',
    'audit_log',
    'otp_codes',
    'password_reset_tokens',
    'rate_limits',
    'counters',
    'import_runs',
    'states',
    'cities',
    'pincodes',
    'areas',
    'countdowns',
    'legal_pages',
    'legal_page_versions',
    'media_assets',
    'lead_drafts',
    'outbox_events',
    'message_templates',
    'message_log'
  ] LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    END IF;
  END LOOP;
END $$;
-- 2) ... plus ANY other table that exists in public (tables added later, extensions) and drizzle's own bookkeeping table.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity LOOP
    BEGIN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.relname);
    EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'skipped % (not owner)', r.relname;
    END;
  END LOOP;
  IF to_regclass('drizzle.__drizzle_migrations') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE drizzle.__drizzle_migrations ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;
-- 3) Public API roles get nothing: no schema usage, no table/sequence/function privileges, no default privileges on new objects.
DO $$
DECLARE role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', role_name);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', role_name);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', role_name);
      EXECUTE format('REVOKE ALL ON SCHEMA public FROM %I', role_name);
      -- objects created from now on by the migration role
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', role_name);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', role_name);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', role_name);
      -- Supabase grants these by default for objects created by postgres / supabase_admin: revoke for those creators too
      -- (each guarded: a role we may not alter is skipped, not fatal)
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
          EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM %I', role_name);
          EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', role_name);
          EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', role_name);
        END IF;
      EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'default privileges for postgres skipped: %', SQLERRM;
      END;
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_admin') THEN
          EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON TABLES FROM %I', role_name);
          EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', role_name);
          EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', role_name);
        END IF;
      EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'default privileges for supabase_admin skipped: %', SQLERRM;
      END;
    END IF;
  END LOOP;
END $$;
-- 4) Supabase Storage: the app uses it ONLY through the server with the service-role key (bypasses RLS). Remove every
--    policy on storage.objects/buckets so anon/authenticated cannot list, read or write through the Storage API, and make
--    the documents bucket private. (Public bucket files still serve through their public URL, which needs no policy.)
--    Skipped silently when there is no storage schema (PGlite) or this role may not alter it: then do it in the dashboard.
DO $$
DECLARE p record;
BEGIN
  IF to_regclass('storage.objects') IS NULL THEN RETURN; END IF;
  BEGIN
    FOR p IN SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'storage' AND tablename IN ('objects', 'buckets') LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON storage.%I', p.policyname, p.tablename);
    END LOOP;
    UPDATE storage.buckets SET public = false WHERE name = 'documents';
  EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'storage lock-down skipped (%). Remove policies in Dashboard > Storage > Policies and make the documents bucket Private.', SQLERRM;
  END;
END $$;
