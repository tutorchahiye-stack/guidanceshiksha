"use client";
import { useId, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type Tone = "neutral" | "ok" | "warn" | "bad" | "info" | "accent";

export function Badge({ tone = "neutral", children, dot }: { tone?: Tone; children: ReactNode; dot?: string }) {
  return (
    <span className="a-badge" data-tone={tone}>
      {dot && <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 99, background: dot }} />}
      {children}
    </span>
  );
}

export function StatCard({ label, value, delta, icon, hint }: { label: string; value: ReactNode; delta?: number; icon?: IconName; hint?: string }) {
  return (
    <div className="a-card p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="a-label">{label}</span>
        {icon && <span className="a-muted"><Icon name={icon} size={16} /></span>}
      </div>
      <div className="mt-1.5 text-2xl font-bold tracking-tight">{value}</div>
      <div className="mt-1 flex items-center gap-2 text-[12px]">
        {delta !== undefined && (
          <span style={{ color: delta >= 0 ? "var(--a-ok)" : "var(--a-bad)", fontWeight: 600 }}>
            {delta >= 0 ? "+" : ""}{delta}%
          </span>
        )}
        {hint && <span className="a-muted">{hint}</span>}
      </div>
    </div>
  );
}

export function EmptyState({ title, hint, action, icon = "search" }: { title: string; hint?: string; action?: ReactNode; icon?: IconName }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <div className="a-muted rounded-full p-3" style={{ background: "var(--a-surface2)" }}><Icon name={icon} size={24} /></div>
      <p className="a-h2">{title}</p>
      {hint && <p className="a-muted max-w-sm">{hint}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function FormField({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: (id: string) => ReactNode; htmlFor?: string }) {
  const gen = useId();
  const id = htmlFor ?? gen;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="a-label">{label}</label>
      {children(id)}
      {hint && !error && <p className="a-muted text-[12px]">{hint}</p>}
      {error && <p role="alert" className="text-[12px]" style={{ color: "var(--a-bad)" }}>{error}</p>}
    </div>
  );
}

export function Tabs<K extends string>({ tabs, value, onChange, label, variant = "underline" }: { tabs: { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void; label: string; variant?: "underline" | "pill" }) {
  const pill = variant === "pill";
  return (
    <div className={pill ? "a-pills" : "a-tabs"} role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" className={pill ? "a-pill-tab" : "a-tab"} aria-selected={value === t.key} onClick={() => onChange(t.key)}>
          {t.label}{t.count !== undefined && <span className="a-muted ml-1.5 font-normal">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, breadcrumb }: { title: string; subtitle?: string; actions?: ReactNode; breadcrumb?: { label: string; href?: string }[] }) {
  return (
    <div className="a-pagehead">
      <div className="min-w-0">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav aria-label="Breadcrumb" className="a-crumbs">
            {breadcrumb.map((b, i) => (<span key={b.label + i} className="flex items-center gap-1">{i > 0 && <span aria-hidden="true">/</span>}{b.href ? <a href={b.href}>{b.label}</a> : <span aria-current="page">{b.label}</span>}</span>))}
          </nav>
        )}
        <h1 className="a-h1">{title}</h1>
        {subtitle && <p className="a-muted mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search..." }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative min-w-[180px] flex-1">
      <span className="a-muted pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2"><Icon name="search" size={16} /></span>
      <input className="a-input" style={{ paddingLeft: 32 }} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function FilterSelect({ value, onChange, options, all, label }: { value: string; onChange: (v: string) => void; options: readonly string[] | { value: string; label: string }[]; all: string; label: string }) {
  return (
    <select className="a-select" style={{ width: "auto", minWidth: 120, maxWidth: "100%" }} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">{all}</option>
      {(options as (string | { value: string; label: string })[]).map((o) => {
        const v = typeof o === "string" ? o : o.value;
        return <option key={v} value={v}>{typeof o === "string" ? o : o.label}</option>;
      })}
    </select>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="a-label">{label}</div>
      <div className="mt-0.5 break-words">{children}</div>
    </div>
  );
}
