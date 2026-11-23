-- Performance + scale indexes (additive, idempotent). Apply with the normal migrate command.
-- 1) btree indexes for hot list / lookup paths that had none.
CREATE INDEX IF NOT EXISTS "payments_student_idx" ON "payments" ("student_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payments_site_created_idx" ON "payments" ("site_id", "created_at" DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "applications_site_created_idx" ON "applications" ("site_id", "created_at" DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_site_at_idx" ON "audit_log" ("site_id", "at" DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "leads_site_mobile_created_idx" ON "leads" ("site_id", "mobile", "created_at" DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "leads_site_assigned_idx" ON "leads" ("site_id", "assigned_to");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "password_reset_expires_idx" ON "password_reset_tokens" ("expires_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "otp_codes_expires_idx" ON "otp_codes" ("expires_at");
--> statement-breakpoint
-- 2) pg_trgm GIN indexes so ILIKE '%term%' admin searches (leads, students, colleges, applications, drafts) stay index-backed.
--    Guarded: if the extension cannot be created (e.g. local PGlite without contrib) the indexes are skipped, nothing fails.
DO $$
BEGIN
  BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_trgm unavailable (%), skipping trigram indexes', SQLERRM;
  END;
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS leads_name_trgm ON leads USING gin (name gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS leads_mobile_trgm ON leads USING gin (mobile gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS leads_email_trgm ON leads USING gin (email gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS leads_city_trgm ON leads USING gin (city gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS students_name_trgm ON students USING gin (name gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS students_mobile_trgm ON students USING gin (mobile gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS students_email_trgm ON students USING gin (email gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS colleges_name_trgm ON colleges USING gin (name gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS colleges_short_name_trgm ON colleges USING gin (short_name gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS colleges_city_trgm ON colleges USING gin (city gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS applications_no_trgm ON applications USING gin (application_no gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS lead_drafts_name_trgm ON lead_drafts USING gin (name gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS lead_drafts_mobile_trgm ON lead_drafts USING gin (mobile gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS audit_log_user_email_trgm ON audit_log USING gin (user_email gin_trgm_ops)';
  END IF;
END $$;
