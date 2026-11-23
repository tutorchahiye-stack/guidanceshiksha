import type { Feature } from "@/lib/rbac";
import type { IconName } from "./ui/Icon";

/**
 * SINGLE sidebar config. To add a screen, append one line to NAV:
 *   { href: "/admin/foo", label: "Foo", icon: "leads", feature: "content", group: "Content" }
 * - group: sidebar section (accordion header; the group of the current page opens automatically). A new name creates a new group.
 * - feature / anyOf: RBAC feature(s) needed to see the entry (omit = everyone).
 * - mobile: true also shows it in the bottom bar. Order here = order in the sidebar.
 */
export type NavItem = { href: string; label: string; icon: IconName; feature?: Feature; anyOf?: Feature[]; group: string; mobile?: boolean };

export const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", group: "Today", mobile: true },
  { href: "/admin/quick", label: "Quick Updates", icon: "plus", anyOf: ["content", "leads", "colleges"], group: "Today", mobile: true },
  { href: "/admin/leads", label: "Leads", icon: "leads", feature: "leads", group: "Leads & Students", mobile: true },
  { href: "/admin/students", label: "Students", icon: "students", feature: "students", group: "Leads & Students" },
  { href: "/admin/applications", label: "Applications", icon: "apps", feature: "applications", group: "Leads & Students" },
  { href: "/admin/payments", label: "Payments", icon: "pay", feature: "payments", group: "Leads & Students" },
  { href: "/admin/blog", label: "Blog & Notices", icon: "content", feature: "content", group: "Content" },
  { href: "/admin/seo", label: "SEO Centre", icon: "globe", feature: "seo", group: "Content" },
  { href: "/admin/content", label: "Pages & SEO", icon: "eye", feature: "content", group: "Content" },
  { href: "/admin/countdowns", label: "Countdowns", icon: "bell", feature: "content", group: "Content" },
  { href: "/admin/media", label: "Media Library", icon: "image", feature: "content", group: "Content" },
  { href: "/admin/colleges", label: "Colleges", icon: "college", feature: "colleges", group: "Catalog", mobile: true },
  { href: "/admin/courses", label: "Courses", icon: "apps", feature: "colleges", group: "Catalog" },
  { href: "/admin/exams", label: "Exams", icon: "audit", feature: "colleges", group: "Catalog" },
  { href: "/admin/institutes", label: "Institutes", icon: "college", feature: "colleges", group: "Catalog" },
  { href: "/admin/locations", label: "Locations", icon: "globe", feature: "colleges", group: "Catalog" },
  { href: "/admin/settings", label: "Site Settings", icon: "settings", feature: "settings", group: "Site" },
  { href: "/admin/integrations", label: "Integrations", icon: "link", feature: "settings", group: "Site" },
  { href: "/admin/legal", label: "Legal Pages", icon: "shield", feature: "content", group: "Site" },
  { href: "/admin/team", label: "Team", icon: "team", feature: "users", group: "Team & Audit" },
  { href: "/admin/audit", label: "Activity Log", icon: "audit", feature: "audit", group: "Team & Audit" },
];
