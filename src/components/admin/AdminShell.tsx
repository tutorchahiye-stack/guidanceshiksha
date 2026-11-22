"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ROLES, ROLE_LABEL, primaryRole, roleLabelOf, type Feature, type SiteScope } from "@/lib/rbac";
import { useAdmin } from "./AdminProvider";
import { ChangePassword } from "./ChangePassword";
import { Icon, type IconName } from "./ui/Icon";
import { Badge } from "./ui/primitives";

type NavItem = { href: string; label: string; icon: IconName; feature?: Feature; anyOf?: Feature[]; group: string; mobile?: boolean };
const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", group: "Today", mobile: true },
  { href: "/admin/quick", label: "Quick Updates", icon: "plus", anyOf: ["content", "leads", "colleges"], group: "Today", mobile: true },
  { href: "/admin/leads", label: "Leads", icon: "leads", feature: "leads", group: "Leads & Students", mobile: true },
  { href: "/admin/students", label: "Students", icon: "students", feature: "students", group: "Leads & Students" },
  { href: "/admin/applications", label: "Applications", icon: "apps", feature: "applications", group: "Leads & Students" },
  { href: "/admin/payments", label: "Payments", icon: "pay", feature: "payments", group: "Leads & Students" },
  { href: "/admin/blog", label: "Blog & Notices", icon: "content", feature: "content", group: "Content" },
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

function useOutside(ref: React.RefObject<HTMLElement | null>, on: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const d = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) on(); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") on(); };
    document.addEventListener("mousedown", d);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", d); document.removeEventListener("keydown", k); };
  }, [ref, on, active]);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const a = useAdmin();
  const path = usePathname();
  const [pw, setPw] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutside(menuRef, () => setMenu(false), menu);

  useEffect(() => { try { setCollapsed(localStorage.getItem("adm.collapsed") === "1"); } catch { /* ignore */ } }, []);
  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => {
    if (!drawer) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setDrawer(false); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [drawer]);

  const toggleGroup = (g: string) => setClosed((c) => (c.includes(g) ? c.filter((x) => x !== g) : [...c, g]));
  const toggleCollapse = () => { setCollapsed((c) => { try { localStorage.setItem("adm.collapsed", c ? "0" : "1"); } catch { /* ignore */ } return !c; }); };
  const items = NAV.filter((n) => (n.anyOf ? n.anyOf.some((x) => a.can(x, "view")) : !n.feature || a.can(n.feature, "view")));
  const groups = Array.from(new Set(items.map((i) => i.group)));
  const best = items.map((i) => i.href.split("?")[0]).filter((h) => (h === "/admin" ? path === "/admin" : path === h || path.startsWith(h + "/"))).sort((x, y) => y.length - x.length)[0];
  const active = (href: string) => href.split("?")[0] === best && !href.includes("?");
  const role = primaryRole(a.me);
  const realRole = primaryRole(a.me);
  void realRole;

  const Nav = ({ compact }: { compact: boolean }) => (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-3 overflow-y-auto px-2 py-3">
      {groups.map((g) => {
        const shut = !compact && closed.includes(g) && !items.some((i) => i.group === g && active(i.href));
        return (
          <div key={g}>
            {!compact && (
              <button type="button" className="a-navgroup a-label uppercase tracking-wider" style={{ fontSize: 11 }} aria-expanded={!shut} onClick={() => toggleGroup(g)}>
                {g}<Icon name={shut ? "chevR" : "chevD"} size={14} />
              </button>
            )}
            {!shut && (
              <div className="flex flex-col gap-0.5">
                {items.filter((i) => i.group === g).map((i) => (
                  <Link key={i.group + i.label} href={i.href} className="a-nav" aria-current={active(i.href) ? "page" : undefined} title={compact ? i.label : undefined} style={compact ? { justifyContent: "center" } : undefined}>
                    <Icon name={i.icon} />
                    {compact ? <span className="a-sr">{i.label}</span> : <span className="truncate">{i.label}</span>}
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
  const Brand = ({ compact }: { compact: boolean }) => (
    <div className="flex h-14 items-center gap-2.5 border-b px-4" style={{ borderColor: "var(--a-border)" }}>
      <span className="grid h-8 w-8 flex-none place-items-center rounded-lg text-[13px] font-bold" style={{ background: "var(--a-accent)", color: "var(--a-accent-fg)" }}>E</span>
      {!compact && <span className="truncate font-semibold">Edu Admin</span>}
    </div>
  );

  return (
    <div className="flex h-full">
      {/* desktop sidebar */}
      <aside className="hidden flex-none flex-col border-r md:flex" style={{ width: collapsed ? 64 : 232, background: "var(--a-surface)", borderColor: "var(--a-border)", transition: "width .15s" }}>
        <Brand compact={collapsed} />
        <Nav compact={collapsed} />
      </aside>
      {/* mobile drawer */}
      {drawer && (
        <>
          <div className="a-scrim md:hidden" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside className="fixed bottom-0 left-0 top-0 z-[61] flex w-[272px] max-w-[85vw] flex-col md:hidden" style={{ background: "var(--a-surface)" }} role="dialog" aria-modal="true" aria-label="Navigation menu">
            <div className="flex items-center justify-between border-b pr-2" style={{ borderColor: "var(--a-border)" }}>
              <Brand compact={false} />
              <button type="button" className="a-btn a-btn-ghost a-btn-icon" onClick={() => setDrawer(false)} aria-label="Close menu"><Icon name="close" /></button>
            </div>
            <Nav compact={false} />
          </aside>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 flex-none items-center gap-2 border-b px-3 sm:px-4" style={{ background: "var(--a-surface)", borderColor: "var(--a-border)" }}>
          <button type="button" className="a-btn a-btn-ghost a-btn-icon md:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <button type="button" className="a-btn a-btn-ghost a-btn-icon hidden md:inline-flex" onClick={toggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}><Icon name="menu" /></button>

          <div className="flex min-w-0 items-center gap-1.5">
            <span className="a-muted hidden sm:inline"><Icon name="globe" size={16} /></span>
            <label className="a-sr" htmlFor="site-switch">Site</label>
            <select id="site-switch" className="a-select" style={{ width: "auto", maxWidth: "46vw", fontWeight: 600 }} value={a.site} onChange={(e) => a.setSite(e.target.value as SiteScope)}>
              {a.sites.length > 1 && <option value="all">All sites</option>}
              {a.me.sites.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
            </select>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <span className="hidden sm:inline-flex"><Badge tone="accent">{roleLabelOf(role)}</Badge></span>
            <button type="button" className="a-btn a-btn-ghost a-btn-icon" aria-label="Toggle dark mode" onClick={() => a.setTheme(a.theme === "dark" ? "light" : "dark")}><Icon name="moon" /></button>
            <div className="relative" ref={menuRef}>
              <button type="button" className="a-btn a-btn-ghost" style={{ padding: "0 6px" }} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                <span className="grid h-7 w-7 place-items-center rounded-full text-[12px] font-bold" style={{ background: "var(--a-accent-soft)", color: "var(--a-accent)" }}>{a.user.name.split(" ").map((p) => p[0]).join("")}</span>
                <span className="hidden max-w-[110px] truncate sm:inline">{a.user.name}</span>
                <Icon name="chevD" size={16} />
              </button>
              {menu && (
                <div role="menu" className="a-card absolute right-0 top-full z-40 mt-1.5 w-[270px] max-w-[calc(100vw-24px)] p-3" style={{ boxShadow: "0 12px 32px rgb(0 0 0 / .2)" }}>
                  <p className="font-semibold">{a.user.name}</p>
                  <p className="a-muted mb-2 truncate">{a.user.email}</p>
                  <div className="mb-3 flex items-center gap-2"><Badge tone="accent">{roleLabelOf(role)}</Badge>{a.viewAs && <Badge tone="warn">Demo role</Badge>}</div>
                  {a.me.user.isSuperAdmin && (
                    <div className="mb-3 rounded-lg p-2.5" style={{ background: "var(--a-surface2)" }}>
                      <label htmlFor="view-as" className="a-label">Preview UI as role</label>
                      <select id="view-as" className="a-select mt-1" value={a.viewAs ?? ""} onChange={(e) => a.setViewAs((e.target.value || null) as never)}>
                        <option value="">My real role (Super Admin)</option>
                        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      </select>
                      <p className="a-muted mt-1 text-[11.5px]">Hides screens in this browser only. The server still applies your real permissions.</p>
                    </div>
                  )}
                  <button type="button" role="menuitem" className="a-btn mb-2 w-full" onClick={() => { setMenu(false); setPw(true); }}>Change password</button>
                  <button type="button" role="menuitem" className="a-btn w-full" onClick={() => { void a.logout(); }}><Icon name="logout" size={16} />Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {a.viewAs && (
          <div className="flex flex-wrap items-center gap-2 px-4 py-1.5 text-[12.5px]" style={{ background: "var(--a-warn-bg)", color: "var(--a-warn)" }}>
            Previewing as <b>{ROLE_LABEL[a.viewAs]}</b> (all sites).
            <button type="button" className="underline" onClick={() => a.setViewAs(null)}>Exit</button>
          </div>
        )}
        <main className="a-main-pad min-h-0 flex-1 overflow-y-auto p-3 sm:p-5" id="admin-main" tabIndex={-1}>
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
      <nav className="a-bottomnav md:hidden" aria-label="Quick navigation">
        {items.filter((i) => i.mobile).map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}><Icon name={i.icon} size={22} />{i.label.split(" ")[0]}</Link>
        ))}
        <button type="button" onClick={() => setDrawer(true)} aria-label="Open full menu"><Icon name="menu" size={22} />More</button>
      </nav>
      <ChangePassword open={pw} onClose={() => setPw(false)} />
    </div>
  );
}
