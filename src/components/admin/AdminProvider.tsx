"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { accessibleSites, can as canRaw, previewAs, type Action, type Feature, type Me, type Role, type SiteKey, type SiteScope } from "@/lib/rbac";
import { api } from "./api";
import { ToastProvider } from "./ui/Toast";

type Theme = "auto" | "light" | "dark";

export const SITE_DOT: Record<SiteKey, string> = { guidance: "#4f46e5", jee: "#e11d48", cuet: "#0d9488" };

/* ---- root: theme + remembered site (also used by the login pages) ---- */
type Prefs = { theme: Theme; setTheme: (t: Theme) => void; site: SiteScope; setSite: (s: SiteScope) => void };
const PrefsCtx = createContext<Prefs | null>(null);
const usePrefs = () => {
  const c = useContext(PrefsCtx);
  if (!c) throw new Error("outside AdminProvider");
  return c;
};

const K = { site: "adm.site", theme: "adm.theme" };
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } };

export function AdminProvider({ children }: { children: ReactNode }) {
  const [site, setSiteState] = useState<SiteScope>("all");
  const [theme, setThemeState] = useState<Theme>("auto");
  useEffect(() => {
    const s = read(K.site);
    if (s === "all" || s === "guidance" || s === "jee" || s === "cuet") setSiteState(s);
    const t = read(K.theme);
    if (t === "light" || t === "dark") setThemeState(t);
  }, []);
  const setSite = useCallback((s: SiteScope) => { setSiteState(s); write(K.site, s); }, []);
  const setTheme = useCallback((t: Theme) => { setThemeState(t); write(K.theme, t === "auto" ? null : t); }, []);
  const prefs = useMemo(() => ({ theme, setTheme, site, setSite }), [theme, setTheme, site, setSite]);
  return (
    <PrefsCtx.Provider value={prefs}>
      <ToastProvider>
        <div className="adm fixed inset-0 z-50 overflow-hidden" data-theme={theme === "auto" ? undefined : theme}>{children}</div>
      </ToastProvider>
    </PrefsCtx.Provider>
  );
}

/* ---- panel: the signed-in admin (resolved server-side in the panel layout) ---- */
type Ctx = {
  me: Me;
  /** Effective identity for the UI (honours the super-admin "view as" preview). */
  user: Me["user"];
  site: SiteScope;
  setSite: (s: SiteScope) => void;
  sites: SiteKey[];
  /** Site param for API calls: the key, or undefined for "all my sites". */
  siteParam: string | undefined;
  viewAs: Role | null;
  setViewAs: (r: Role | null) => void;
  can: (feature: Feature, action?: Action) => boolean;
  /** can() for a specific site (row-level checks). */
  canAt: (site: SiteKey, feature: Feature, action?: Action) => boolean;
  inScope: (s: SiteKey) => boolean;
  theme: Theme;
  setTheme: (t: Theme) => void;
  logout: () => Promise<void>;
  siteName: (k: string | null | undefined) => string;
};
const AdminCtx = createContext<Ctx | null>(null);
export const useAdmin = () => {
  const c = useContext(AdminCtx);
  if (!c) throw new Error("useAdmin outside SessionProvider");
  return c;
};

export function SessionProvider({ me: realMe, children }: { me: Me; children: ReactNode }) {
  const prefs = usePrefs();
  const [viewAs, setViewAsState] = useState<Role | null>(null);
  useEffect(() => { const r = read("adm.viewAs"); if (r && realMe.user.isSuperAdmin) setViewAsState(r as Role); }, [realMe.user.isSuperAdmin]);
  const setViewAs = useCallback((r: Role | null) => { setViewAsState(r); write("adm.viewAs", r); }, []);

  const me = useMemo(() => (viewAs && realMe.user.isSuperAdmin ? previewAs(realMe, viewAs) : realMe), [realMe, viewAs]);
  const sites = useMemo(() => accessibleSites(me), [me]);
  const site: SiteScope = prefs.site !== "all" && !sites.includes(prefs.site) ? "all" : prefs.site;
  const logout = useCallback(async () => {
    try { await api("auth/logout", { method: "POST", body: {} }); } catch { /* cookie may already be gone */ }
    // Hard navigation: the Next router cache can hold a stale "/admin/login -> /admin" redirect and bounce you back in.
    window.location.assign("/admin/login");
  }, []);

  const value: Ctx = useMemo(() => ({
    me, user: me.user, site, setSite: prefs.setSite, sites, siteParam: site === "all" ? undefined : site, viewAs, setViewAs, theme: prefs.theme, setTheme: prefs.setTheme, logout,
    can: (f, a = "view") => canRaw(me, site, f, a),
    canAt: (s, f, a = "view") => canRaw(me, s, f, a),
    inScope: (s) => sites.includes(s) && (site === "all" || site === s),
    siteName: (k) => me.sites.find((s) => s.key === k)?.name ?? (k ? String(k) : "All sites"),
  }), [me, site, prefs.setSite, prefs.theme, prefs.setTheme, sites, viewAs, setViewAs, logout]);

  return <AdminCtx.Provider value={value}>{children}</AdminCtx.Provider>;
}

/** Wrap a screen: shows a "no access" state if the user cannot view the feature in the current scope. */
export function Guard({ feature, children }: { feature: Feature; children: ReactNode }) {
  const { can } = useAdmin();
  if (!can(feature, "view")) {
    return (
      <div className="a-card mx-auto mt-10 max-w-md p-8 text-center">
        <p className="a-h2">You do not have access to this section</p>
        <p className="a-muted mt-1">Your role has no &ldquo;{feature}&rdquo; permission for the selected site. Switch site or ask a Super Admin.</p>
      </div>
    );
  }
  return <>{children}</>;
}
