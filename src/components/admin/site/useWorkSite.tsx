"use client";
/** Which site a per-site screen edits: the sidebar site switcher when one site is selected, otherwise a small picker shown on the screen. */
import { useState, type ReactNode } from "react";
import { useAdmin } from "../AdminProvider";
import type { SiteKey, SiteScope } from "@/lib/rbac";

export function useWorkSite(): { key: SiteKey; picker: ReactNode; multi: boolean } {
  const { site, sites, me } = useAdmin();
  const [pick, setPick] = useState<SiteKey | "">("");
  const key: SiteKey = site !== "all" ? site : pick && sites.includes(pick) ? pick : sites[0];
  const multi = site === "all" && sites.length > 1;
  const picker = multi ? (
    <div className="flex items-center gap-2">
      <label htmlFor="work-site" className="a-label">Editing site</label>
      <select id="work-site" className="a-select" style={{ width: "auto", fontWeight: 600 }} value={key} onChange={(e) => setPick(e.target.value as SiteKey)}>
        {me.sites.filter((s) => sites.includes(s.key)).map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
      </select>
    </div>
  ) : null;
  return { key, picker, multi };
}

/** Small "what is this" help box used across the site-control screens. */
export function Help({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="rounded-lg p-3 text-[12.5px]" style={{ background: "var(--a-info-bg)", color: "var(--a-text)", border: "1px solid var(--a-border)" }}>
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div className="a-muted" style={{ color: "inherit", opacity: 0.85 }}>{children}</div>
    </div>
  );
}

/** Confirm dialog state helper: `const [ask, dialog] = useConfirm(); ask({title, body, confirmLabel, danger}).then(ok => ...)`. */
export { useConfirm } from "./useConfirm";

/**
 * Global site scope chosen in the top bar (persisted in localStorage, can be preset with `?site=jee`).
 * `key`: 'all' | 'guidance' | 'jee' | 'cuet'.  `param`: undefined when 'all' (pass straight to useApi query: `{ site: param }`).
 * `withSite(url)` appends `site=<key>` to an API url (nothing when 'all').  `set(key)` changes it.
 * Every list/page should read this instead of keeping its own site filter.
 */
export function useSiteScope(): { key: SiteScope; param: string | undefined; set: (s: SiteScope) => void; withSite: (url: string) => string } {
  const { site, setSite } = useAdmin();
  return {
    key: site, param: site === "all" ? undefined : site, set: setSite,
    withSite: (url) => (site === "all" ? url : `${url}${url.includes("?") ? "&" : "?"}site=${site}`),
  };
}
