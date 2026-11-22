/**
 * Shared vocabulary (plain string unions, stored as `text` columns so adding a value never needs a migration).
 * Safe to import from API routes, zod schemas and scripts. Feature/action names mirror src/lib/rbac.ts.
 */
export const SITE_KEYS = ["guidance", "jee", "cuet"] as const;
export type SiteKey = (typeof SITE_KEYS)[number];

export const FEATURES = ["leads", "students", "applications", "payments", "content", "colleges", "seo", "settings", "users", "audit"] as const;
export type Feature = (typeof FEATURES)[number];
export const ACTIONS = ["view", "create", "edit", "delete", "export"] as const;
export type Action = (typeof ACTIONS)[number];
export type Permission = `${Feature}:${Action}`;

export const ROLE_KEYS = ["super_admin", "site_admin", "content_editor", "counsellor", "accounts", "viewer"] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export const APPLICATION_STATUSES = ["new", "docs_pending", "verified", "payment_done", "admitted", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  new: "New", docs_pending: "Docs pending", verified: "Verified", payment_done: "Payment done", admitted: "Admitted", rejected: "Rejected",
};
/** Allowed transitions for the admin workflow (see services/applications.ts changeApplicationStatus). */
export const APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  new: ["docs_pending", "verified", "rejected"],
  docs_pending: ["new", "verified", "rejected"],
  verified: ["docs_pending", "payment_done", "rejected"],
  payment_done: ["admitted", "rejected"],
  admitted: [],
  rejected: ["new"],
};

export const DOCUMENT_STATUSES = ["pending", "verified", "rejected"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const PAYMENT_STATUSES = ["created", "pending", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const LEAD_STATUSES = ["new", "contacted", "interested", "follow_up", "converted", "not_interested", "invalid", "duplicate", "incomplete"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const COLLEGE_CATEGORIES = ["ipu", "ncr-private", "deemed"] as const;
export type CollegeCategory = (typeof COLLEGE_CATEGORIES)[number];

export const CONTENT_STATUSES = ["draft", "scheduled", "published", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const OTP_PURPOSES = ["signup", "login", "reset", "verify"] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];
