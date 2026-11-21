import type { Action, Feature, RoleKey } from "./db/enums";

/**
 * Default permission matrix per role. Mirrors ROLE_DEFAULTS in src/lib/rbac.ts (same feature/action names)
 * and adds the server-only `colleges` and `audit` features plus the `export` action. Seeded into
 * role_permissions; admins can later edit role_permissions in the DB (the DB is the source of truth at runtime).
 */
const ALL: Action[] = ["view", "create", "edit", "delete", "export"];
const RW: Action[] = ["view", "create", "edit"];
const RWX: Action[] = ["view", "create", "edit", "export"];
const RO: Action[] = ["view"];
const ROX: Action[] = ["view", "export"];
const NONE: Action[] = [];

export type PermMatrix = Record<Feature, Action[]>;

export const ROLE_DEFAULT_PERMISSIONS: Record<RoleKey, PermMatrix> = {
  super_admin: { leads: ALL, students: ALL, applications: ALL, payments: ALL, content: ALL, colleges: ALL, seo: ALL, settings: ALL, users: ALL, audit: ALL },
  site_admin: { leads: ALL, students: ALL, applications: ALL, payments: RWX, content: ALL, colleges: ALL, seo: ALL, settings: RW, users: RO, audit: RO },
  content_editor: { leads: NONE, students: NONE, applications: NONE, payments: NONE, content: RW, colleges: RW, seo: RW, settings: NONE, users: NONE, audit: NONE },
  counsellor: { leads: RWX, students: RW, applications: RWX, payments: NONE, content: NONE, colleges: RO, seo: NONE, settings: NONE, users: NONE, audit: NONE },
  accounts: { leads: NONE, students: ROX, applications: ROX, payments: RWX, content: NONE, colleges: NONE, seo: NONE, settings: NONE, users: NONE, audit: NONE },
  viewer: { leads: RO, students: RO, applications: RO, payments: NONE, content: RO, colleges: RO, seo: RO, settings: NONE, users: NONE, audit: NONE },
};

export const ROLE_META: Record<RoleKey, { label: string; description: string }> = {
  super_admin: { label: "Super Admin", description: "Full access to every site, setting and user." },
  site_admin: { label: "Site Admin", description: "Runs one or more sites: everything except managing users." },
  content_editor: { label: "Content Editor", description: "Pages, notices, news, blog, colleges and SEO." },
  counsellor: { label: "Counsellor", description: "Leads, students and applications; no payments or settings." },
  accounts: { label: "Accounts", description: "Payments and read-only student/application data." },
  viewer: { label: "Viewer", description: "Read-only access to non-sensitive screens." },
};
