/**
 * Drizzle schema (PostgreSQL; identical on Supabase Postgres and local PGlite).
 * Conventions: snake_case columns, uuid pks (gen_random_uuid), timestamptz, soft delete via `deleted_at`
 * where records matter (always filter `isNull(table.deletedAt)`), content tables carry `site_id`
 * (NULL = shared by all sites). Statuses are `text` typed by unions in ./enums. Money = integer paise.
 */
import { sql } from "drizzle-orm";
import {
  boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, unique, uuid, type AnyPgColumn,
} from "drizzle-orm/pg-core";
import type {
  Action, ApplicationStatus, CollegeCategory, ContentStatus, DocumentStatus, Feature, LeadStatus, OtpPurpose, PaymentStatus,
} from "./enums";

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () => ts("updated_at").notNull().defaultNow().$onUpdate(() => new Date());
const deletedAt = () => ts("deleted_at");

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
  verified: boolean("verified").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  hidden: boolean("hidden").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [index("colleges_category_idx").on(t.category), index("colleges_city_idx").on(t.city)]);

export const collegeProgrammes = pgTable("college_programmes", {
  id: id(),
  collegeId: uuid("college_id").notNull().references(() => colleges.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  dept: text("dept").notNull(),
  level: text("level").notNull(), // UG | PG | Diploma | PhD
  duration: text("duration"),
  intake: text("intake"),
  sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [index("college_programmes_college_idx").on(t.collegeId), index("college_programmes_dept_idx").on(t.dept)]);

export const departments = pgTable("departments", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  blurb: text("blurb"),
  eligibility: text("eligibility"),
  exams: jsonb("exams").$type<{ label: string; slug: string }[]>().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const courses = pgTable("courses", {
  id: id(),
  departmentId: uuid("department_id").references(() => departments.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  level: text("level").notNull().default("UG"),
  sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [unique("courses_dept_name_uq").on(t.departmentId, t.name)]);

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
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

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
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}, (t) => [
  unique("posts_site_slug_uq").on(t.siteId, t.slug).nullsNotDistinct(),
  index("posts_type_status_idx").on(t.type, t.status, t.publishedAt),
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
