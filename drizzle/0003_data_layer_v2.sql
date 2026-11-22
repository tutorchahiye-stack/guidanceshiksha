CREATE TABLE IF NOT EXISTS "areas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"pincode_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"source_url" text,
	"fetched_at" timestamp with time zone,
	"import_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "areas_city_slug_uq" UNIQUE("city_id","slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"state_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'district' NOT NULL,
	"region" text DEFAULT 'other' NOT NULL,
	"parent_id" uuid,
	"aliases" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"latitude" double precision,
	"longitude" double precision,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"source_url" text,
	"fetched_at" timestamp with time zone,
	"import_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "cities_state_slug_uq" UNIQUE("state_id","slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "college_exams" (
	"college_id" uuid NOT NULL,
	"exam_id" uuid NOT NULL,
	"note" text,
	"source_url" text,
	CONSTRAINT "college_exams_college_id_exam_id_pk" PRIMARY KEY("college_id","exam_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "countdowns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid,
	"label" text NOT NULL,
	"subtitle" text,
	"target_at" timestamp with time zone NOT NULL,
	"link_url" text,
	"cta_label" text,
	"placement" text DEFAULT 'home_strip' NOT NULL,
	"page_path" text,
	"priority" integer DEFAULT 0 NOT NULL,
	"tone" text,
	"active" boolean DEFAULT true NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exam_courses" (
	"exam_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"note" text,
	CONSTRAINT "exam_courses_exam_id_course_id_pk" PRIMARY KEY("exam_id","course_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "import_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"version" text,
	"source_url" text,
	"status" text DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"stats" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"checksum" text,
	"triggered_by" text,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ipu_programme_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"label" text NOT NULL,
	"level" text,
	"evidence" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source_url" text,
	"fetched_at" timestamp with time zone,
	"import_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ipu_programme_codes_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "lead_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"session_id" text NOT NULL,
	"form_key" text NOT NULL,
	"fields" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"last_step" text,
	"name" text,
	"mobile" text,
	"email" text,
	"utm" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"page_url" text,
	"referrer" text,
	"ip" text,
	"user_agent" text,
	"converted_lead_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lead_drafts_session_form_uq" UNIQUE("site_id","session_id","form_key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "legal_page_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"body" jsonb NOT NULL,
	"changed_by" uuid,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "legal_page_versions_uq" UNIQUE("page_id","version")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "legal_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"body" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"effective_at" timestamp with time zone,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "legal_pages_site_slug_uq" UNIQUE NULLS NOT DISTINCT("site_id","slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid,
	"key" text NOT NULL,
	"bucket" text DEFAULT 'public-assets' NOT NULL,
	"url" text,
	"mime" text NOT NULL,
	"size_bytes" integer,
	"width" integer,
	"height" integer,
	"alt" text,
	"title" text,
	"folder" text DEFAULT 'general' NOT NULL,
	"checksum" text,
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "media_assets_bucket_key_uq" UNIQUE("bucket","key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "message_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid,
	"channel" text NOT NULL,
	"template_id" uuid,
	"outbox_event_id" uuid,
	"to_address" text NOT NULL,
	"subject" text,
	"body" text,
	"entity_type" text,
	"entity_id" text,
	"status" text DEFAULT 'queued' NOT NULL,
	"provider" text,
	"provider_message_id" text,
	"error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "message_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid,
	"key" text NOT NULL,
	"channel" text NOT NULL,
	"name" text NOT NULL,
	"subject" text,
	"body" text NOT NULL,
	"variables" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"provider_template_id" text,
	"language" text DEFAULT 'en' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "message_templates_uq" UNIQUE NULLS NOT DISTINCT("site_id","key","channel","language")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "outbox_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid,
	"type" text NOT NULL,
	"aggregate_type" text,
	"aggregate_id" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 5 NOT NULL,
	"run_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_at" timestamp with time zone,
	"locked_by" text,
	"last_error" text,
	"processed_at" timestamp with time zone,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pincodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pincode" text NOT NULL,
	"office_name" text NOT NULL,
	"office_type" text,
	"delivery_status" text,
	"division" text,
	"circle" text,
	"district" text,
	"city_id" uuid,
	"state_id" uuid NOT NULL,
	"latitude" double precision,
	"longitude" double precision,
	"active" boolean DEFAULT true NOT NULL,
	"source_url" text,
	"fetched_at" timestamp with time zone,
	"import_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pincodes_pin_office_uq" UNIQUE("pincode","office_name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "states" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"kind" text DEFAULT 'state' NOT NULL,
	"country_code" text DEFAULT 'IN' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"source_url" text,
	"fetched_at" timestamp with time zone,
	"import_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "course_id" uuid;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "seats" integer;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "annual_fee_paise" integer;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "fee_source_url" text;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "source_url" text;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "fetched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "import_run_id" uuid;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "college_programmes" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "logo_media_id" uuid;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "city_id" uuid;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "state_id" uuid;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "area_id" uuid;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "pincode_id" uuid;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "pincode" text;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "latitude" double precision;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "longitude" double precision;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "ipu_code" text;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "source_url" text;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "fetched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "colleges" ADD COLUMN IF NOT EXISTS "import_run_id" uuid;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "slug" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "short_name" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "category_id" uuid;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "stream" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "duration_text" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "duration_months" integer;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "ipu_programme_code" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "short_description" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "eligibility" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "aliases" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "source_url" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "fetched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "import_run_id" uuid;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "icon" text;--> statement-breakpoint
ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN IF NOT EXISTS "eligibility_text" text;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "utm_source" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "utm_medium" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "utm_campaign" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "utm_term" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "utm_content" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "referrer" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "city_id" uuid;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "course_id" uuid;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "college_id" uuid;--> statement-breakpoint
ALTER TABLE "partner_institutes" ADD COLUMN IF NOT EXISTS "logo_media_id" uuid;--> statement-breakpoint
ALTER TABLE "partner_institutes" ADD COLUMN IF NOT EXISTS "college_id" uuid;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "canonical_url" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "focus_keyword" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "schema_type" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "tags" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "author_name" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "noindex" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "scheduled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "logo_light_key" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "logo_dark_key" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "icon_key" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "og_image_key" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "address" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "map_embed_url" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "map_url" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "latitude" double precision;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "longitude" double precision;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "office_hours" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "youtube_playlist_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "catalog_scope" jsonb;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'areas_city_id_cities_id_fk') THEN ALTER TABLE "areas" ADD CONSTRAINT "areas_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'areas_pincode_id_pincodes_id_fk') THEN ALTER TABLE "areas" ADD CONSTRAINT "areas_pincode_id_pincodes_id_fk" FOREIGN KEY ("pincode_id") REFERENCES "public"."pincodes"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'areas_import_run_id_import_runs_id_fk') THEN ALTER TABLE "areas" ADD CONSTRAINT "areas_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cities_state_id_states_id_fk') THEN ALTER TABLE "cities" ADD CONSTRAINT "cities_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "public"."states"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cities_parent_id_cities_id_fk') THEN ALTER TABLE "cities" ADD CONSTRAINT "cities_parent_id_cities_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cities"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cities_import_run_id_import_runs_id_fk') THEN ALTER TABLE "cities" ADD CONSTRAINT "cities_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'college_exams_college_id_colleges_id_fk') THEN ALTER TABLE "college_exams" ADD CONSTRAINT "college_exams_college_id_colleges_id_fk" FOREIGN KEY ("college_id") REFERENCES "public"."colleges"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'college_exams_exam_id_exams_id_fk') THEN ALTER TABLE "college_exams" ADD CONSTRAINT "college_exams_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'countdowns_site_id_sites_id_fk') THEN ALTER TABLE "countdowns" ADD CONSTRAINT "countdowns_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'countdowns_created_by_admin_users_id_fk') THEN ALTER TABLE "countdowns" ADD CONSTRAINT "countdowns_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'countdowns_updated_by_admin_users_id_fk') THEN ALTER TABLE "countdowns" ADD CONSTRAINT "countdowns_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exam_courses_exam_id_exams_id_fk') THEN ALTER TABLE "exam_courses" ADD CONSTRAINT "exam_courses_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exam_courses_course_id_courses_id_fk') THEN ALTER TABLE "exam_courses" ADD CONSTRAINT "exam_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ipu_programme_codes_import_run_id_import_runs_id_fk') THEN ALTER TABLE "ipu_programme_codes" ADD CONSTRAINT "ipu_programme_codes_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lead_drafts_site_id_sites_id_fk') THEN ALTER TABLE "lead_drafts" ADD CONSTRAINT "lead_drafts_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lead_drafts_converted_lead_id_leads_id_fk') THEN ALTER TABLE "lead_drafts" ADD CONSTRAINT "lead_drafts_converted_lead_id_leads_id_fk" FOREIGN KEY ("converted_lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'legal_page_versions_page_id_legal_pages_id_fk') THEN ALTER TABLE "legal_page_versions" ADD CONSTRAINT "legal_page_versions_page_id_legal_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'legal_page_versions_changed_by_admin_users_id_fk') THEN ALTER TABLE "legal_page_versions" ADD CONSTRAINT "legal_page_versions_changed_by_admin_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'legal_pages_site_id_sites_id_fk') THEN ALTER TABLE "legal_pages" ADD CONSTRAINT "legal_pages_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'legal_pages_updated_by_admin_users_id_fk') THEN ALTER TABLE "legal_pages" ADD CONSTRAINT "legal_pages_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'media_assets_site_id_sites_id_fk') THEN ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'media_assets_uploaded_by_admin_users_id_fk') THEN ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_admin_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'message_log_site_id_sites_id_fk') THEN ALTER TABLE "message_log" ADD CONSTRAINT "message_log_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'message_log_template_id_message_templates_id_fk') THEN ALTER TABLE "message_log" ADD CONSTRAINT "message_log_template_id_message_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."message_templates"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'message_log_outbox_event_id_outbox_events_id_fk') THEN ALTER TABLE "message_log" ADD CONSTRAINT "message_log_outbox_event_id_outbox_events_id_fk" FOREIGN KEY ("outbox_event_id") REFERENCES "public"."outbox_events"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'message_templates_site_id_sites_id_fk') THEN ALTER TABLE "message_templates" ADD CONSTRAINT "message_templates_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'outbox_events_site_id_sites_id_fk') THEN ALTER TABLE "outbox_events" ADD CONSTRAINT "outbox_events_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pincodes_city_id_cities_id_fk') THEN ALTER TABLE "pincodes" ADD CONSTRAINT "pincodes_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pincodes_state_id_states_id_fk') THEN ALTER TABLE "pincodes" ADD CONSTRAINT "pincodes_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "public"."states"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pincodes_import_run_id_import_runs_id_fk') THEN ALTER TABLE "pincodes" ADD CONSTRAINT "pincodes_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'states_import_run_id_import_runs_id_fk') THEN ALTER TABLE "states" ADD CONSTRAINT "states_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "areas_pincode_idx" ON "areas" USING btree ("pincode_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cities_region_idx" ON "cities" USING btree ("region","active","sort_order");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cities_name_idx" ON "cities" USING btree ("name");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "college_exams_exam_idx" ON "college_exams" USING btree ("exam_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "countdowns_site_idx" ON "countdowns" USING btree ("site_id","placement","active","priority");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "exam_courses_course_idx" ON "exam_courses" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "import_runs_source_idx" ON "import_runs" USING btree ("source","started_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "lead_drafts_updated_idx" ON "lead_drafts" USING btree ("site_id","updated_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "lead_drafts_mobile_idx" ON "lead_drafts" USING btree ("mobile");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "lead_drafts_open_idx" ON "lead_drafts" USING btree ("site_id","converted_lead_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "media_assets_folder_idx" ON "media_assets" USING btree ("folder","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "media_assets_checksum_idx" ON "media_assets" USING btree ("checksum");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "message_log_entity_idx" ON "message_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "message_log_status_idx" ON "message_log" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "message_log_site_idx" ON "message_log" USING btree ("site_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "outbox_events_due_idx" ON "outbox_events" USING btree ("status","run_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "outbox_events_aggregate_idx" ON "outbox_events" USING btree ("aggregate_type","aggregate_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "outbox_events_idem_uq" ON "outbox_events" USING btree ("idempotency_key") WHERE "outbox_events"."idempotency_key" is not null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pincodes_pin_idx" ON "pincodes" USING btree ("pincode");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pincodes_city_idx" ON "pincodes" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pincodes_state_idx" ON "pincodes" USING btree ("state_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "states_slug_uq" ON "states" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "states_code_uq" ON "states" USING btree ("code") WHERE "states"."code" is not null;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'college_programmes_course_id_courses_id_fk') THEN ALTER TABLE "college_programmes" ADD CONSTRAINT "college_programmes_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'college_programmes_import_run_id_import_runs_id_fk') THEN ALTER TABLE "college_programmes" ADD CONSTRAINT "college_programmes_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'colleges_logo_media_id_media_assets_id_fk') THEN ALTER TABLE "colleges" ADD CONSTRAINT "colleges_logo_media_id_media_assets_id_fk" FOREIGN KEY ("logo_media_id") REFERENCES "public"."media_assets"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'colleges_city_id_cities_id_fk') THEN ALTER TABLE "colleges" ADD CONSTRAINT "colleges_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'colleges_state_id_states_id_fk') THEN ALTER TABLE "colleges" ADD CONSTRAINT "colleges_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "public"."states"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'colleges_area_id_areas_id_fk') THEN ALTER TABLE "colleges" ADD CONSTRAINT "colleges_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'colleges_pincode_id_pincodes_id_fk') THEN ALTER TABLE "colleges" ADD CONSTRAINT "colleges_pincode_id_pincodes_id_fk" FOREIGN KEY ("pincode_id") REFERENCES "public"."pincodes"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'colleges_import_run_id_import_runs_id_fk') THEN ALTER TABLE "colleges" ADD CONSTRAINT "colleges_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'courses_category_id_course_categories_id_fk') THEN ALTER TABLE "courses" ADD CONSTRAINT "courses_category_id_course_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."course_categories"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'courses_import_run_id_import_runs_id_fk') THEN ALTER TABLE "courses" ADD CONSTRAINT "courses_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_city_id_cities_id_fk') THEN ALTER TABLE "leads" ADD CONSTRAINT "leads_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_course_id_courses_id_fk') THEN ALTER TABLE "leads" ADD CONSTRAINT "leads_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_college_id_colleges_id_fk') THEN ALTER TABLE "leads" ADD CONSTRAINT "leads_college_id_colleges_id_fk" FOREIGN KEY ("college_id") REFERENCES "public"."colleges"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'partner_institutes_logo_media_id_media_assets_id_fk') THEN ALTER TABLE "partner_institutes" ADD CONSTRAINT "partner_institutes_logo_media_id_media_assets_id_fk" FOREIGN KEY ("logo_media_id") REFERENCES "public"."media_assets"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'partner_institutes_college_id_colleges_id_fk') THEN ALTER TABLE "partner_institutes" ADD CONSTRAINT "partner_institutes_college_id_colleges_id_fk" FOREIGN KEY ("college_id") REFERENCES "public"."colleges"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "college_programmes_course_idx" ON "college_programmes" USING btree ("course_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "college_programmes_college_course_uq" ON "college_programmes" USING btree ("college_id","course_id") WHERE "college_programmes"."course_id" is not null and "college_programmes"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "colleges_city_id_idx" ON "colleges" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "colleges_pincode_idx" ON "colleges" USING btree ("pincode");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "colleges_ipu_code_uq" ON "colleges" USING btree ("ipu_code") WHERE "colleges"."ipu_code" is not null and "colleges"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "courses_slug_uq" ON "courses" USING btree ("slug") WHERE "courses"."slug" is not null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "courses_dept_idx" ON "courses" USING btree ("department_id","level","sort_order");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "courses_ipu_code_idx" ON "courses" USING btree ("ipu_programme_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "leads_utm_source_idx" ON "leads" USING btree ("site_id","utm_source");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "leads_utm_campaign_idx" ON "leads" USING btree ("site_id","utm_campaign");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "leads_email_idx" ON "leads" USING btree ("email");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "posts_scheduled_idx" ON "posts" USING btree ("status","scheduled_at");
--> statement-breakpoint
-- Backfill the new utm_* columns from the utm jsonb captured so far (idempotent: only fills NULLs).
UPDATE "leads" SET "utm_source" = "utm"->>'utm_source' WHERE "utm_source" IS NULL AND "utm"->>'utm_source' IS NOT NULL;--> statement-breakpoint
UPDATE "leads" SET "utm_medium" = "utm"->>'utm_medium' WHERE "utm_medium" IS NULL AND "utm"->>'utm_medium' IS NOT NULL;--> statement-breakpoint
UPDATE "leads" SET "utm_campaign" = "utm"->>'utm_campaign' WHERE "utm_campaign" IS NULL AND "utm"->>'utm_campaign' IS NOT NULL;--> statement-breakpoint
UPDATE "leads" SET "utm_term" = "utm"->>'utm_term' WHERE "utm_term" IS NULL AND "utm"->>'utm_term' IS NOT NULL;--> statement-breakpoint
UPDATE "leads" SET "utm_content" = "utm"->>'utm_content' WHERE "utm_content" IS NULL AND "utm"->>'utm_content' IS NOT NULL;--> statement-breakpoint
-- Row Level Security deny-all for the new tables (same policy as 0001; Supabase anon/authenticated get nothing).
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated';
  END IF;
END $$;
