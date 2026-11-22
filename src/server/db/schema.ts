/**
 * Drizzle schema (PostgreSQL; identical on Supabase Postgres and local PGlite).
 * Conventions: snake_case columns, uuid pks (gen_random_uuid), timestamptz, soft delete via `deleted_at`
 * where records matter (always filter `isNull(table.deletedAt)`), content tables carry `site_id`
 * (NULL = shared by all sites). Statuses are `text` typed by unions in ./enums. Money = integer paise.
 */
import { sql } from "drizzle-orm";
import {
  boolean, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, unique, uuid, type AnyPgColumn,
} from "drizzle-orm/pg-core";
import type {
  Action, ApplicationStatus, CollegeCategory, ContentStatus, DocumentStatus, Feature, LeadStatus, OtpPurpose, PaymentStatus,
} from "./enums";

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () => ts("updated_at").notNull().defaultNow().$onUpdate(() => new Date());
const deletedAt = () => ts("deleted_at");
/** Provenance of imported records: source page, when it was fetched, and the import run that last touched it. */
const importMeta = () => ({
  sourceUrl: text("source_url"),
  fetchedAt: ts("fetched_at"),
  importRunId: uuid("import_run_id").references((): AnyPgColumn => importRuns.id, { onDelete: "set null" }),
});

// ---------------------------------------------------------------- sites
export const sites = pgTable("sites", {
  id: id(),
  key: text("key").notNull().unique(), // guidance | jee | cuet
  domain: text("domain").notNull(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  tagline: text("tagline"),
  legalEntity: text("legal_entity"),
  /** Prefix for application numbers, e.g. "GS". */
  appNoPrefix: text("app_no_prefix").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// ---------------------------------------------------------------- admin users + RBAC
export const adminUsers = pgTable("admin_users", {
  id: id(),
  email: text("email").notNull(), // stored lower-case
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  isSuperAdmin: boolean("is_super_admin").notNull().default(false),
  status: text("status").$type<"active" | "disabled">().notNull().default("active"),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: ts("locked_until"),
  lastLoginAt: ts("last_login_at"),
  /** Bump to invalidate every issued session JWT for this user. */
  tokenVersion: integer("token_version").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [uniqueIndex("admin_users_email_uq").on(t.email)]);

export const roles = pgTable("roles", {
  id: id(),
  key: text("key").notNull().unique(), // super_admin | site_admin | ...
  label: text("label").notNull(),
  description: text("description"),
  isSystem: boolean("is_system").notNull().default(true),
  createdAt: createdAt(),
});

export const rolePermissions = pgTable("role_permissions", {
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  feature: text("feature").$type<Feature>().notNull(),
  action: text("action").$type<Action>().notNull(),
}, (t) => [primaryKey({ columns: [t.roleId, t.feature, t.action] })]);

export const userSiteRoles = pgTable("user_site_roles", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => adminUsers.id, { onDelete: "cascade" }),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "restrict" }),
  createdAt: createdAt(),
}, (t) => [unique("user_site_roles_user_site_uq").on(t.userId, t.siteId), index("user_site_roles_site_idx").on(t.siteId)]);

// ---------------------------------------------------------------- students (shared identity across sites)
export const students = pgTable("students", {
  id: id(),
  name: text("name").notNull(),
  mobile: text("mobile").notNull(), // normalised: 10 digits, no country code
  email: text("email"), // lower-case
  passwordHash: text("password_hash").notNull(),
  mobileVerifiedAt: ts("mobile_verified_at"),
  emailVerifiedAt: ts("email_verified_at"),
  status: text("status").$type<"active" | "blocked">().notNull().default("active"),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: ts("locked_until"),
  lastLoginAt: ts("last_login_at"),
  tokenVersion: integer("token_version").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  uniqueIndex("students_mobile_uq").on(t.mobile),
  uniqueIndex("students_email_uq").on(t.email).where(sql`${t.email} is not null`),
]);

export const studentSiteProfiles = pgTable("student_site_profiles", {
  id: id(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  registeredAt: ts("registered_at").notNull().defaultNow(),
  /** Per-site registration extras (city, class, stream, referral...). */
  profile: jsonb("profile").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [unique("student_site_profiles_uq").on(t.studentId, t.siteId), index("student_site_profiles_site_idx").on(t.siteId)]);

// ---------------------------------------------------------------- applications
export const applications = pgTable("applications", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id),
  studentId: uuid("student_id").notNull().references(() => students.id),
  applicationNo: text("application_no").notNull(), // e.g. GS27000001
  status: text("status").$type<ApplicationStatus>().notNull().default("new"),
  currentStep: integer("current_step").notNull().default(1),
  /** "passed" | "appearing"; mirrors the s10st / s12st fields of the registration form. */
  class10Status: text("class10_status"),
  class12Status: text("class12_status"),
  /** Whole multi-step form (personal, address, class10/12 marks, s10st, s12st, guardian...). */
  stepData: jsonb("step_data").$type<Record<string, unknown>>().notNull().default({}),
  courseChoices: jsonb("course_choices").$type<string[]>().notNull().default([]),
  collegeChoices: jsonb("college_choices").$type<string[]>().notNull().default([]),
  assignedTo: uuid("assigned_to").references(() => adminUsers.id, { onDelete: "set null" }),
  remarks: text("remarks"),
  submittedAt: ts("submitted_at"),
  verifiedAt: ts("verified_at"),
  admittedAt: ts("admitted_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  unique("applications_site_no_uq").on(t.siteId, t.applicationNo),
  index("applications_student_idx").on(t.studentId),
  index("applications_site_status_idx").on(t.siteId, t.status),
  index("applications_submitted_idx").on(t.submittedAt),
]);

export const applicationDocuments = pgTable("application_documents", {
  id: id(),
  applicationId: uuid("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // photo | signature | class10 | class12 | id_proof | category | other
  storageBucket: text("storage_bucket").notNull().default("documents"),
  storageKey: text("storage_key").notNull(),
  fileName: text("file_name"),
  mimeType: text("mime_type"),
  sizeBytes: integer("size_bytes"),
  status: text("status").$type<DocumentStatus>().notNull().default("pending"),
  remarks: text("remarks"),
  verifiedBy: uuid("verified_by").references(() => adminUsers.id, { onDelete: "set null" }),
  verifiedAt: ts("verified_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [index("application_documents_app_idx").on(t.applicationId)]);

export const payments = pgTable("payments", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id),
  applicationId: uuid("application_id").references(() => applications.id),
  studentId: uuid("student_id").references(() => students.id),
  gateway: text("gateway").notNull(), // razorpay | mock
  orderId: text("order_id").notNull(),
  txnId: text("txn_id"),
  amountPaise: integer("amount_paise").notNull(),
  currency: text("currency").notNull().default("INR"),
  purpose: text("purpose").notNull().default("registration_fee"),
  status: text("status").$type<PaymentStatus>().notNull().default("created"),
  receiptNo: text("receipt_no"),
  failureReason: text("failure_reason"),
  paidAt: ts("paid_at"),
  raw: jsonb("raw").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  unique("payments_gateway_order_uq").on(t.gateway, t.orderId),
  uniqueIndex("payments_site_receipt_uq").on(t.siteId, t.receiptNo).where(sql`${t.receiptNo} is not null`),
  index("payments_app_idx").on(t.applicationId),
  index("payments_site_status_idx").on(t.siteId, t.status),
]);

// ---------------------------------------------------------------- leads
export const leads = pgTable("leads", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id),
  source: text("source").notNull().default("website"), // enquiry-form | hero | popup | whatsapp | phone | import ...
  name: text("name").notNull(),
  mobile: text("mobile").notNull(),
  email: text("email"),
  city: text("city"),
  course: text("course"),
  message: text("message"),
  utm: jsonb("utm").$type<Record<string, string>>().notNull().default({}),
  pageUrl: text("page_url"),
  status: text("status").$type<LeadStatus>().notNull().default("new"),
  assignedTo: uuid("assigned_to").references(() => adminUsers.id, { onDelete: "set null" }),
  consent: boolean("consent").notNull().default(false),
  /** utm_* mirrored from `utm` into real columns so reports/filters can use indexes (the jsonb stays the full capture). */
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmTerm: text("utm_term"),
  utmContent: text("utm_content"),
  referrer: text("referrer"),
  /** Optional normalised references (the text `city` / `course` stay as typed by the visitor). */
  cityId: uuid("city_id").references((): AnyPgColumn => cities.id, { onDelete: "set null" }),
  courseId: uuid("course_id").references((): AnyPgColumn => courses.id, { onDelete: "set null" }),
  collegeId: uuid("college_id").references((): AnyPgColumn => colleges.id, { onDelete: "set null" }),
  duplicateOf: uuid("duplicate_of").references((): AnyPgColumn => leads.id, { onDelete: "set null" }),
  ip: text("ip"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  index("leads_site_status_idx").on(t.siteId, t.status),
  index("leads_site_created_idx").on(t.siteId, t.createdAt),
  index("leads_mobile_idx").on(t.mobile),
  index("leads_assigned_idx").on(t.assignedTo),
  index("leads_utm_source_idx").on(t.siteId, t.utmSource),
  index("leads_utm_campaign_idx").on(t.siteId, t.utmCampaign),
  index("leads_email_idx").on(t.email),
]);

export const leadNotes = pgTable("lead_notes", {
  id: id(),
  leadId: uuid("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").references(() => adminUsers.id, { onDelete: "set null" }),
  kind: text("kind").$type<"note" | "call" | "status" | "assign" | "system">().notNull().default("note"),
  body: text("body").notNull(),
  meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
}, (t) => [index("lead_notes_lead_idx").on(t.leadId, t.createdAt)]);

// ---------------------------------------------------------------- colleges / courses / exams (shared across sites)
export const colleges = pgTable("colleges", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  shortName: text("short_name"),
  category: text("category").$type<CollegeCategory>().notNull(),
  ownership: text("ownership"), // Private | Government | Deemed | Aided
  city: text("city"),
  state: text("state"),
  address: text("address"),
  established: text("established"),
  affiliation: text("affiliation"),
  approvals: jsonb("approvals").$type<string[]>().notNull().default([]),
  website: text("website"),
  approxFeeText: text("approx_fee_text"),
  approxFeeSourceUrl: text("approx_fee_source_url"),
  about: text("about"),
  highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
  contactPhone: text("contact_phone"),
  contactEmail: text("contact_email"),
  sources: jsonb("sources").$type<string[]>().notNull().default([]),
  logoKey: text("logo_key"),
  logoMediaId: uuid("logo_media_id").references((): AnyPgColumn => mediaAssets.id, { onDelete: "set null" }),
  /** Normalised geo references (the free-text city/state/address above stay for compatibility). */
  cityId: uuid("city_id").references((): AnyPgColumn => cities.id, { onDelete: "set null" }),
  stateId: uuid("state_id").references((): AnyPgColumn => states.id, { onDelete: "set null" }),
  areaId: uuid("area_id").references((): AnyPgColumn => areas.id, { onDelete: "set null" }),
  pincodeId: uuid("pincode_id").references((): AnyPgColumn => pincodes.id, { onDelete: "set null" }),
  pincode: text("pincode"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  /** GGSIPU institution code. NULL when the official source does not publish one (the affiliated-institute PDF does not). */
  ipuCode: text("ipu_code"),
  verified: boolean("verified").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  hidden: boolean("hidden").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  index("colleges_category_idx").on(t.category),
  index("colleges_city_idx").on(t.city),
  index("colleges_city_id_idx").on(t.cityId),
  index("colleges_pincode_idx").on(t.pincode),
  uniqueIndex("colleges_ipu_code_uq").on(t.ipuCode).where(sql`${t.ipuCode} is not null and ${t.deletedAt} is null`),
]);

export const collegeProgrammes = pgTable("college_programmes", {
  id: id(),
  collegeId: uuid("college_id").notNull().references(() => colleges.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  dept: text("dept").notNull(),
  level: text("level").notNull(), // UG | PG | Diploma | PhD
  duration: text("duration"),
  intake: text("intake"),
  sortOrder: integer("sort_order").notNull().default(0),
  /** Link to the programme catalog (`courses`); the text columns above stay as the displayed label. */
  courseId: uuid("course_id").references((): AnyPgColumn => courses.id, { onDelete: "set null" }),
  seats: integer("seats"),
  annualFeePaise: integer("annual_fee_paise"),
  feeSourceUrl: text("fee_source_url"),
  active: boolean("active").notNull().default(true),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  index("college_programmes_college_idx").on(t.collegeId),
  index("college_programmes_dept_idx").on(t.dept),
  index("college_programmes_course_idx").on(t.courseId),
  uniqueIndex("college_programmes_college_course_uq").on(t.collegeId, t.courseId).where(sql`${t.courseId} is not null and ${t.deletedAt} is null`),
]);

export const departments = pgTable("departments", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  blurb: text("blurb"),
  eligibility: text("eligibility"),
  exams: jsonb("exams").$type<{ label: string; slug: string }[]>().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  icon: text("icon"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
});

export const courses = pgTable("courses", {
  id: id(),
  departmentId: uuid("department_id").references(() => departments.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  level: text("level").notNull().default("UG"), // UG | PG | Diploma | PhD | Certificate
  sortOrder: integer("sort_order").notNull().default(0),
  /** Programme catalog fields. */
  slug: text("slug"),
  shortName: text("short_name"),
  categoryId: uuid("category_id").references((): AnyPgColumn => courseCategories.id, { onDelete: "set null" }),
  stream: text("stream"), // Science | Commerce | Arts | ... (free text, admin-editable)
  durationText: text("duration_text"), // "4 years"
  durationMonths: integer("duration_months"),
  /** GGSIPU programme / CET code (e.g. 131 = B.Tech). Several courses can share one code, so this is NOT unique. */
  ipuProgrammeCode: text("ipu_programme_code"),
  shortDescription: text("short_description"),
  eligibility: text("eligibility"),
  aliases: jsonb("aliases").$type<string[]>().notNull().default([]),
  active: boolean("active").notNull().default(true),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  unique("courses_dept_name_uq").on(t.departmentId, t.name),
  uniqueIndex("courses_slug_uq").on(t.slug).where(sql`${t.slug} is not null`),
  index("courses_dept_idx").on(t.departmentId, t.level, t.sortOrder),
  index("courses_ipu_code_idx").on(t.ipuProgrammeCode),
]);

/** GGSIPU programme (CET) codes as published on ipu.ac.in admission pages. One row per code. */
export const ipuProgrammeCodes = pgTable("ipu_programme_codes", {
  id: id(),
  code: text("code").notNull().unique(),
  label: text("label").notNull(),
  level: text("level"),
  evidence: jsonb("evidence").$type<{ title: string; page: string }[]>().notNull().default([]),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Site-level course categories (cards on /courses): programme group + eligibility + which sites show it. */
export const courseCategories = pgTable("course_categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  programmeGroup: text("programme_group"),
  summary: text("summary"),
  programmes: jsonb("programmes").$type<string[]>().notNull().default([]),
  eligibility: text("eligibility"),
  siteKeys: jsonb("site_keys").$type<string[]>().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
});

export const exams = pgTable("exams", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  fullName: text("full_name"),
  examGroup: text("exam_group"),
  conductingBody: text("conducting_body"),
  level: text("level"),
  mode: text("mode"),
  short: text("short"),
  about: text("about"),
  usedFor: jsonb("used_for").$type<string[]>().notNull().default([]),
  eligibility: jsonb("eligibility").$type<string[]>().notNull().default([]),
  documents: jsonb("documents").$type<string[]>().notNull().default([]),
  pattern: jsonb("pattern").$type<string[]>().notNull().default([]),
  website: text("website"),
  collegesQuery: text("colleges_query"),
  verify: jsonb("verify").$type<string[]>().notNull().default([]),
  related: jsonb("related").$type<string[]>().notNull().default([]),
  eligibilityText: text("eligibility_text"),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
});

/** Exam -> programmes it is accepted for. */
export const examCourses = pgTable("exam_courses", {
  examId: uuid("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  courseId: uuid("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  note: text("note"),
}, (t) => [primaryKey({ columns: [t.examId, t.courseId] }), index("exam_courses_course_idx").on(t.courseId)]);

/** Exam -> colleges that accept it (with an optional source). */
export const collegeExams = pgTable("college_exams", {
  collegeId: uuid("college_id").notNull().references(() => colleges.id, { onDelete: "cascade" }),
  examId: uuid("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  note: text("note"),
  sourceUrl: text("source_url"),
}, (t) => [primaryKey({ columns: [t.collegeId, t.examId] }), index("college_exams_exam_idx").on(t.examId)]);

// ---------------------------------------------------------------- content (site_id NULL = all sites)
const siteRef = () => uuid("site_id").references(() => sites.id, { onDelete: "cascade" });

export const notices = pgTable("notices", {
  id: id(),
  siteId: siteRef(),
  title: text("title").notNull(),
  category: text("category").notNull().default("General"), // Admission | Examination | Counselling | General | Update
  source: text("source").notNull().default("Guidance"), // IPU | NTA | Guidance | JEE Scholarship | CUET Scholarship
  url: text("url").notNull(),
  summary: text("summary"),
  pinned: boolean("pinned").notNull().default(false),
  status: text("status").$type<ContentStatus>().notNull().default("published"),
  publishedAt: ts("published_at").notNull().defaultNow(),
  externalId: text("external_id"),
  createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  index("notices_site_pub_idx").on(t.siteId, t.status, t.publishedAt),
  uniqueIndex("notices_external_uq").on(t.siteId, t.externalId).where(sql`${t.externalId} is not null`),
]);

export type PostBlockRow = { h?: string; p?: string[]; list?: string[] };

export const posts = pgTable("posts", {
  id: id(),
  siteId: siteRef(),
  type: text("type").$type<"news" | "blog">().notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  excerpt: text("excerpt"),
  /** Array of blocks (same shape as PostBlock in src/data/posts.ts). */
  body: jsonb("body").$type<PostBlockRow[]>().notNull().default([]),
  category: text("category"),
  readMins: integer("read_mins"),
  status: text("status").$type<ContentStatus>().notNull().default("published"),
  publishedAt: ts("published_at"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  ogImage: text("og_image"),
  authorId: uuid("author_id").references(() => adminUsers.id, { onDelete: "set null" }),
  /** SEO extras. meta_title = seo_title, meta_description = seo_description, reading_time = read_mins (existing columns). */
  canonicalUrl: text("canonical_url"),
  focusKeyword: text("focus_keyword"),
  schemaType: text("schema_type").$type<"Article" | "NewsArticle" | "BlogPosting" | "FAQPage" | "HowTo">(),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  authorName: text("author_name"),
  noindex: boolean("noindex").notNull().default(false),
  scheduledAt: ts("scheduled_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  unique("posts_site_slug_uq").on(t.siteId, t.slug).nullsNotDistinct(),
  index("posts_type_status_idx").on(t.type, t.status, t.publishedAt),
  index("posts_scheduled_idx").on(t.status, t.scheduledAt),
]);

export const faqs = pgTable("faqs", {
  id: id(),
  siteId: siteRef(),
  category: text("category").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [index("faqs_site_idx").on(t.siteId, t.category, t.sortOrder)]);

export const downloads = pgTable("downloads", {
  id: id(),
  siteId: siteRef(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  fileType: text("file_type").notNull().default("pdf"),
  category: text("category"),
  storageBucket: text("storage_bucket"),
  storageKey: text("storage_key"),
  url: text("url"), // external/static url when there is no stored file
  sizeLabel: text("size_label"),
  leadGated: boolean("lead_gated").notNull().default(false),
  downloadCount: integer("download_count").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [unique("downloads_site_slug_uq").on(t.siteId, t.slug).nullsNotDistinct()]);

export const testimonials = pgTable("testimonials", {
  id: id(),
  siteId: siteRef(),
  name: text("name").notNull(),
  role: text("role"),
  text: text("text").notNull(),
  rating: integer("rating"),
  isPlaceholder: boolean("is_placeholder").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [index("testimonials_site_idx").on(t.siteId, t.sortOrder)]);

export const banners = pgTable("banners", {
  id: id(),
  siteId: siteRef(),
  imageKey: text("image_key"),
  imageUrl: text("image_url"),
  mobileImageKey: text("mobile_image_key"),
  mobileImageUrl: text("mobile_image_url"),
  alt: text("alt").notNull(),
  title: text("title"),
  subtitle: text("subtitle"),
  tone: text("tone"), // navy | red | green | blue (placeholder gradient when there is no image)
  href: text("href").notNull(),
  cta: text("cta"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  startsAt: ts("starts_at"),
  endsAt: ts("ends_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [index("banners_site_idx").on(t.siteId, t.active, t.sortOrder)]);

export const partnerInstitutes = pgTable("partner_institutes", {
  id: id(),
  siteId: siteRef(),
  name: text("name").notNull(),
  slug: text("slug"),
  logoKey: text("logo_key"),
  logoUrl: text("logo_url"),
  logoMediaId: uuid("logo_media_id").references((): AnyPgColumn => mediaAssets.id, { onDelete: "set null" }),
  collegeId: uuid("college_id").references((): AnyPgColumn => colleges.id, { onDelete: "set null" }),
  url: text("url"),
  city: text("city"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [index("partner_institutes_site_idx").on(t.siteId, t.active, t.sortOrder)]);

export type SiteContact = { phones: string[]; emails: string[]; whatsapp: string; offices: { label: string; address: string }[]; hours?: string };
export type SiteTheme = { navy: string; navyDark: string; accent: string; accent2: string; bg: string; blue?: string };
/** Slugs of departments / course categories, course levels (UG, PG ...) and college categories shown on a site. [] = no restriction. */
export type CatalogScope = { departments: string[]; levels: string[]; courseCategories: string[]; collegeCategories: string[]; courseSlugs?: string[] };
export type SiteSeoDefaults = { title: string; description: string; keywords: string[]; ogImage?: string };

export const siteSettings = pgTable("site_settings", {
  siteId: uuid("site_id").primaryKey().references(() => sites.id, { onDelete: "cascade" }),
  contact: jsonb("contact").$type<SiteContact>().notNull(),
  countdownDate: ts("countdown_date"),
  countdownLabel: text("countdown_label"),
  countdownText: text("countdown_text"),
  theme: jsonb("theme").$type<SiteTheme>().notNull(),
  seo: jsonb("seo").$type<SiteSeoDefaults>().notNull(),
  social: jsonb("social").$type<{ name: string; url: string }[]>().notNull().default([]),
  analytics: jsonb("analytics").$type<{ gaId?: string; gtmId?: string; metaPixelId?: string }>().notNull().default({}),
  registrationFeePaise: integer("registration_fee_paise"), // null = "To be announced"
  enabledFeatures: jsonb("enabled_features").$type<Record<string, boolean>>().notNull().default({}),
  extra: jsonb("extra").$type<Record<string, unknown>>().notNull().default({}),
  /** Branding: storage keys (public-assets bucket). */
  logoLightKey: text("logo_light_key"),
  logoDarkKey: text("logo_dark_key"),
  iconKey: text("icon_key"),
  ogImageKey: text("og_image_key"),
  /** Contact extras (phones / emails / whatsapp stay in `contact`). */
  address: text("address"),
  mapEmbedUrl: text("map_embed_url"),
  mapUrl: text("map_url"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  officeHours: text("office_hours"),
  youtubePlaylistIds: jsonb("youtube_playlist_ids").$type<string[]>().notNull().default([]),
  /** What this site's menus / filters / forms show. NULL = everything. Empty arrays = no restriction on that axis. */
  catalogScope: jsonb("catalog_scope").$type<CatalogScope>(),
  updatedBy: uuid("updated_by").references(() => adminUsers.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
});

// ---------------------------------------------------------------- audit + security infra
export const auditLog = pgTable("audit_log", {
  id: id(),
  at: ts("at").notNull().defaultNow(),
  actorType: text("actor_type").notNull().default("admin"), // admin | student | system
  userId: uuid("user_id"), // intentionally no FK: audit rows must outlive users
  userEmail: text("user_email"),
  siteId: uuid("site_id"),
  action: text("action").notNull(), // e.g. lead.update, auth.login
  entity: text("entity"),
  entityId: text("entity_id"),
  before: jsonb("before").$type<unknown>(),
  after: jsonb("after").$type<unknown>(),
  ip: text("ip"),
  userAgent: text("user_agent"),
  requestId: text("request_id"),
}, (t) => [index("audit_log_at_idx").on(t.at), index("audit_log_entity_idx").on(t.entity, t.entityId), index("audit_log_user_idx").on(t.userId)]);

export const otpCodes = pgTable("otp_codes", {
  id: id(),
  channel: text("channel").$type<"mobile" | "email">().notNull(),
  target: text("target").notNull(),
  purpose: text("purpose").$type<OtpPurpose>().notNull(),
  codeHash: text("code_hash").notNull(), // HMAC-SHA256(code), never the code itself
  expiresAt: ts("expires_at").notNull(),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(5),
  consumedAt: ts("consumed_at"),
  createdAt: createdAt(),
}, (t) => [index("otp_codes_target_idx").on(t.channel, t.target, t.purpose, t.createdAt)]);

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: id(),
  subjectType: text("subject_type").$type<"admin" | "student">().notNull(),
  subjectId: uuid("subject_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(), // SHA-256 of the emailed token
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
  createdAt: createdAt(),
}, (t) => [index("password_reset_subject_idx").on(t.subjectType, t.subjectId)]);

/** Fixed-window rate limiter that works on serverless (state in DB). */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: ts("window_start").notNull().defaultNow(),
  expiresAt: ts("expires_at").notNull(),
}, (t) => [index("rate_limits_expires_idx").on(t.expiresAt)]);

/** Atomic counters (application number series etc.), keyed by (site_id, name). */
export const counters = pgTable("counters", {
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  value: integer("value").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.siteId, t.name] })]);

// ================================================================ DATA LAYER v2 (migration 0003)
// ---------------------------------------------------------------- import runs (versioned imports, provenance)
/** One row per execution of an import script. Imported records point at the run that last touched them (`import_run_id`). */
export const importRuns = pgTable("import_runs", {
  id: id(),
  /** e.g. ipu.institutes | ipu.programme-codes | indiapost.pincodes */
  source: text("source").notNull(),
  /** Dataset version, e.g. the academic session "2025-26" or a dataset date. */
  version: text("version"),
  sourceUrl: text("source_url"),
  status: text("status").$type<"running" | "success" | "partial" | "failed">().notNull().default("running"),
  startedAt: ts("started_at").notNull().defaultNow(),
  finishedAt: ts("finished_at"),
  /** { created, updated, skipped, gaps: string[] ... } */
  stats: jsonb("stats").$type<Record<string, unknown>>().notNull().default({}),
  checksum: text("checksum"),
  triggeredBy: text("triggered_by"),
  notes: text("notes"),
}, (t) => [index("import_runs_source_idx").on(t.source, t.startedAt)]);

// ---------------------------------------------------------------- geo masters
export const states = pgTable("states", {
  id: id(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  /** ISO 3166-2:IN code (DL, UP, HR ...) when known. */
  code: text("code"),
  kind: text("kind").$type<"state" | "ut">().notNull().default("state"),
  countryCode: text("country_code").notNull().default("IN"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [uniqueIndex("states_slug_uq").on(t.slug), uniqueIndex("states_code_uq").on(t.code).where(sql`${t.code} is not null`)]);

/** District / city level. `region` groups them for filters (Delhi, NCR, Other). */
export const cities = pgTable("cities", {
  id: id(),
  stateId: uuid("state_id").notNull().references(() => states.id, { onDelete: "restrict" }),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  kind: text("kind").$type<"district" | "city">().notNull().default("district"),
  region: text("region").$type<"delhi" | "ncr" | "other">().notNull().default("other"),
  /** Parent district for kind = city (e.g. Noida -> Gautam Buddha Nagar). */
  parentId: uuid("parent_id").references((): AnyPgColumn => cities.id, { onDelete: "set null" }),
  /** Other spellings people use (Gurgaon, Noida ...); used for matching free-text input. */
  aliases: jsonb("aliases").$type<string[]>().notNull().default([]),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  unique("cities_state_slug_uq").on(t.stateId, t.slug),
  index("cities_region_idx").on(t.region, t.active, t.sortOrder),
  index("cities_name_idx").on(t.name),
]);

/** Pincode offices (India Post). One pincode can have several post offices, so unique = (pincode, office_name). */
export const pincodes = pgTable("pincodes", {
  id: id(),
  pincode: text("pincode").notNull(), // 6 digits
  officeName: text("office_name").notNull(),
  officeType: text("office_type"),
  deliveryStatus: text("delivery_status"),
  division: text("division"),
  circle: text("circle"),
  /** Raw district text from the dataset (kept even when city_id is resolved). */
  district: text("district"),
  cityId: uuid("city_id").references(() => cities.id, { onDelete: "set null" }),
  stateId: uuid("state_id").notNull().references(() => states.id, { onDelete: "restrict" }),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  active: boolean("active").notNull().default(true),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  unique("pincodes_pin_office_uq").on(t.pincode, t.officeName),
  index("pincodes_pin_idx").on(t.pincode),
  index("pincodes_city_idx").on(t.cityId),
  index("pincodes_state_idx").on(t.stateId),
]);

/** Localities inside a city/district (optional; seeded from post-office names, extendable by admins). */
export const areas = pgTable("areas", {
  id: id(),
  cityId: uuid("city_id").notNull().references(() => cities.id, { onDelete: "cascade" }),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  pincodeId: uuid("pincode_id").references(() => pincodes.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...importMeta(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [unique("areas_city_slug_uq").on(t.cityId, t.slug), index("areas_pincode_idx").on(t.pincodeId)]);

// ---------------------------------------------------------------- site-level controls
export type CountdownPlacement = "home_strip" | "banner" | "page";

export const countdowns = pgTable("countdowns", {
  id: id(),
  siteId: siteRef(), // NULL = all sites
  label: text("label").notNull(),
  subtitle: text("subtitle"),
  targetAt: ts("target_at").notNull(),
  linkUrl: text("link_url"),
  ctaLabel: text("cta_label"),
  placement: text("placement").$type<CountdownPlacement>().notNull().default("home_strip"),
  /** Optional path when placement = page (e.g. /registration). */
  pagePath: text("page_path"),
  priority: integer("priority").notNull().default(0), // higher wins
  tone: text("tone"),
  active: boolean("active").notNull().default(true),
  startsAt: ts("starts_at"),
  endsAt: ts("ends_at"),
  createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [index("countdowns_site_idx").on(t.siteId, t.placement, t.active, t.priority)]);

export type LegalBlock = { h?: string; p?: string[]; list?: string[] };

export const legalPages = pgTable("legal_pages", {
  id: id(),
  siteId: siteRef(), // NULL = shared text for all sites
  slug: text("slug").notNull(), // privacy-policy | terms-and-conditions | refund-policy | disclaimer
  title: text("title").notNull(),
  description: text("description"),
  body: jsonb("body").$type<LegalBlock[]>().notNull().default([]),
  version: integer("version").notNull().default(1),
  published: boolean("published").notNull().default(true),
  effectiveAt: ts("effective_at"),
  updatedBy: uuid("updated_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [unique("legal_pages_site_slug_uq").on(t.siteId, t.slug).nullsNotDistinct()]);

/** Every published revision of a legal page (written by the admin API when `version` is bumped). */
export const legalPageVersions = pgTable("legal_page_versions", {
  id: id(),
  pageId: uuid("page_id").notNull().references(() => legalPages.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  title: text("title").notNull(),
  body: jsonb("body").$type<LegalBlock[]>().notNull(),
  changedBy: uuid("changed_by").references(() => adminUsers.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [unique("legal_page_versions_uq").on(t.pageId, t.version)]);

// ---------------------------------------------------------------- media library
export const mediaAssets = pgTable("media_assets", {
  id: id(),
  siteId: siteRef(),
  /** Storage key inside `bucket`. */
  key: text("key").notNull(),
  bucket: text("bucket").notNull().default("public-assets"),
  url: text("url"),
  mime: text("mime").notNull(),
  sizeBytes: integer("size_bytes"),
  width: integer("width"),
  height: integer("height"),
  alt: text("alt"),
  title: text("title"),
  folder: text("folder").notNull().default("general"),
  checksum: text("checksum"), // sha256, to detect duplicate uploads
  uploadedBy: uuid("uploaded_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  unique("media_assets_bucket_key_uq").on(t.bucket, t.key),
  index("media_assets_folder_idx").on(t.folder, t.createdAt),
  index("media_assets_checksum_idx").on(t.checksum),
]);

// ---------------------------------------------------------------- partial form capture
export const leadDrafts = pgTable("lead_drafts", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  /** Anonymous browser session id generated client-side. */
  sessionId: text("session_id").notNull(),
  formKey: text("form_key").notNull(), // home-enquiry | popup | registration | college-enquiry ...
  fields: jsonb("fields").$type<Record<string, unknown>>().notNull().default({}),
  lastStep: text("last_step"),
  name: text("name"),
  mobile: text("mobile"),
  email: text("email"),
  utm: jsonb("utm").$type<Record<string, string>>().notNull().default({}),
  pageUrl: text("page_url"),
  referrer: text("referrer"),
  ip: text("ip"),
  userAgent: text("user_agent"),
  /** Set when the visitor finally submitted (or an admin promoted the draft to a lead with status "incomplete"). */
  convertedLeadId: uuid("converted_lead_id").references(() => leads.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  unique("lead_drafts_session_form_uq").on(t.siteId, t.sessionId, t.formKey),
  index("lead_drafts_updated_idx").on(t.siteId, t.updatedAt),
  index("lead_drafts_mobile_idx").on(t.mobile),
  index("lead_drafts_open_idx").on(t.siteId, t.convertedLeadId),
]);

// ---------------------------------------------------------------- events / automation groundwork (tables only; workers come later)
export const outboxEvents = pgTable("outbox_events", {
  id: id(),
  siteId: uuid("site_id").references(() => sites.id, { onDelete: "set null" }),
  type: text("type").notNull(), // lead.created | application.submitted | payment.paid | ...
  aggregateType: text("aggregate_type"),
  aggregateId: text("aggregate_id"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  status: text("status").$type<"pending" | "processing" | "done" | "failed" | "dead">().notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(5),
  runAt: ts("run_at").notNull().defaultNow(),
  lockedAt: ts("locked_at"),
  lockedBy: text("locked_by"),
  lastError: text("last_error"),
  processedAt: ts("processed_at"),
  /** Prevents double-enqueueing the same logical event. */
  idempotencyKey: text("idempotency_key"),
  createdAt: createdAt(),
}, (t) => [
  index("outbox_events_due_idx").on(t.status, t.runAt),
  index("outbox_events_aggregate_idx").on(t.aggregateType, t.aggregateId),
  uniqueIndex("outbox_events_idem_uq").on(t.idempotencyKey).where(sql`${t.idempotencyKey} is not null`),
]);

export type MessageChannel = "email" | "whatsapp" | "sms";

export const messageTemplates = pgTable("message_templates", {
  id: id(),
  siteId: siteRef(), // NULL = shared
  key: text("key").notNull(), // registration_welcome | fee_receipt | payment_due ...
  channel: text("channel").$type<MessageChannel>().notNull(),
  name: text("name").notNull(),
  subject: text("subject"),
  body: text("body").notNull(),
  /** Placeholder names used in the body, e.g. ["name","application_no"]. */
  variables: jsonb("variables").$type<string[]>().notNull().default([]),
  /** DLT template id (SMS) / WhatsApp approved template name. */
  providerTemplateId: text("provider_template_id"),
  language: text("language").notNull().default("en"),
  version: integer("version").notNull().default(1),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [unique("message_templates_uq").on(t.siteId, t.key, t.channel, t.language).nullsNotDistinct()]);

export const messageLog = pgTable("message_log", {
  id: id(),
  siteId: uuid("site_id").references(() => sites.id, { onDelete: "set null" }),
  channel: text("channel").$type<MessageChannel>().notNull(),
  templateId: uuid("template_id").references(() => messageTemplates.id, { onDelete: "set null" }),
  outboxEventId: uuid("outbox_event_id").references(() => outboxEvents.id, { onDelete: "set null" }),
  toAddress: text("to_address").notNull(),
  subject: text("subject"),
  body: text("body"),
  entityType: text("entity_type"), // lead | student | application | payment
  entityId: text("entity_id"),
  status: text("status").$type<"queued" | "sent" | "delivered" | "read" | "failed">().notNull().default("queued"),
  provider: text("provider"),
  providerMessageId: text("provider_message_id"),
  error: text("error"),
  sentAt: ts("sent_at"),
  createdAt: createdAt(),
}, (t) => [
  index("message_log_entity_idx").on(t.entityType, t.entityId),
  index("message_log_status_idx").on(t.status, t.createdAt),
  index("message_log_site_idx").on(t.siteId, t.createdAt),
]);
