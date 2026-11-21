/**
 * RBAC model for the admin panel UI. The SERVER is the gate (src/server/rbac.ts + route() permission checks on every
 * /api/admin route); this module only mirrors names and evaluates the permission lists returned by /api/admin/auth/me
 * so the UI can hide what the server would refuse. "View as role" never changes what the server allows.
 */
export type SiteKey = "guidance" | "jee" | "cuet";
export type SiteScope = SiteKey | "all";
export const SITE_KEYS: SiteKey[] = ["guidance", "jee", "cuet"];

export const FEATURES = ["leads", "students", "applications", "payments", "content", "colleges", "seo", "settings", "users", "audit"] as const;
export type Feature = (typeof FEATURES)[number];
export const ACTIONS = ["view", "create", "edit", "delete", "export"] as const;
export type Action = (typeof ACTIONS)[number];
export type Permission = `${Feature}:${Action}`;

export const ROLES = ["super_admin", "site_admin", "content_editor", "counsellor", "accounts", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  site_admin: "Site Admin",
  content_editor: "Content Editor",
  counsellor: "Counsellor",
  accounts: "Accounts",
  viewer: "Viewer",
};
export const ROLE_DESC: Record<Role, string> = {
  super_admin: "Full access to every site, setting and user.",
  site_admin: "Runs one or more sites: everything except managing users.",
  content_editor: "Pages, notices, news, blog, colleges and SEO.",
  counsellor: "Leads, students and applications; no payments or settings.",
  accounts: "Payments and read-only student/application data.",
  viewer: "Read-only access to non-sensitive screens.",
};
export const FEATURE_LABEL: Record<Feature, string> = {
  leads: "Leads", students: "Students", applications: "Applications", payments: "Payments", content: "Website content", colleges: "Colleges & courses",
  seo: "SEO", settings: "Site settings", users: "Team & roles", audit: "Activity log",
};

/** Shape of GET /api/admin/auth/me. */
export type SiteInfo = { id: string; key: SiteKey; name: string; short: string; domain: string };
export type Me = {
  user: { id: string; name: string; email: string; isSuperAdmin: boolean };
  sites: SiteInfo[];
  /** Keyed by site key. */
  access: Partial<Record<SiteKey, { role: string; roleLabel: string; permissions: string[] }>>;
  /** Super admins only: permission lists per role key (powers the "View as role" preview). */
  rolePermissions?: Record<string, string[]>;
};

export const roleLabelOf = (key: string): string => (ROLE_LABEL as Record<string, string>)[key] ?? key;

/** can(me, site, feature, action). site "all" = allowed on at least one site. */
export function can(me: Me, site: SiteScope, feature: Feature, action: Action = "view"): boolean {
  const perm = `${feature}:${action}`;
  if (me.user.isSuperAdmin) return site === "all" ? me.sites.length > 0 : me.sites.some((s) => s.key === site);
  const has = (k: SiteKey) => !!me.access[k]?.permissions.includes(perm);
  return site === "all" ? me.sites.some((s) => has(s.key)) : has(site);
}

export const accessibleSites = (me: Me): SiteKey[] => me.sites.map((s) => s.key);

/** Highest-privilege role label for the badge. */
export function primaryRole(me: Me): string {
  if (me.user.isSuperAdmin) return "super_admin";
  const roles = Object.values(me.access).map((a) => a?.role);
  return ROLES.find((r) => roles.includes(r)) ?? roles[0] ?? "viewer";
}

/** UI-only preview of another role on every site the (super) admin can see. Server permissions are unaffected. */
export function previewAs(me: Me, role: Role): Me {
  const perms = me.rolePermissions?.[role] ?? [];
  return {
    ...me,
    user: { ...me.user, isSuperAdmin: role === "super_admin" },
    access: Object.fromEntries(me.sites.map((s) => [s.key, { role, roleLabel: roleLabelOf(role), permissions: perms }])),
  };
}

/** Quick Updates hub: which feature each one-click action needs. */
export type QuickAction = "notice" | "news" | "countdown" | "banner" | "download" | "faq" | "review" | "contact" | "college" | "leads";
export const QUICK_FEATURE: Record<QuickAction, Feature> = {
  notice: "content", news: "content", countdown: "content", banner: "content", download: "content",
  faq: "content", review: "content", contact: "content", college: "colleges", leads: "leads",
};
/** Permission to change things; viewers only see the hub read-only. */
export const canQuick = (me: Me, site: SiteScope, a: QuickAction): boolean => can(me, site, QUICK_FEATURE[a], "edit");
