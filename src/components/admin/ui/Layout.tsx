"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import type { Tone } from "./primitives";

/** Card with optional title/description/actions header. */
export function Card({ title, description, actions, children, padded = true, className = "" }: { title?: string; description?: string; actions?: ReactNode; children?: ReactNode; padded?: boolean; className?: string }) {
  return (
    <section className={`a-card min-w-0 ${className}`}>
      {(title || actions) && (
        <header className="a-sec-head">
          <div className="min-w-0">
            {title && <h2 className="a-h2">{title}</h2>}
            {description && <p className="a-muted mt-0.5">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {padded ? <div className="a-sec-body">{children}</div> : children}
    </section>
  );
}
/** Alias: a titled block of a page. */
export const Section = Card;

/** Big, simple action tile for hubs (icon + clear label + one-line hint). */
export function ActionCard({ title, hint, icon, onClick, href, disabled }: { title: string; hint?: string; icon: IconName; onClick?: () => void; href?: string; disabled?: boolean }) {
  const inner = (
    <>
      <span className="grid h-11 w-11 flex-none place-items-center rounded-xl" style={{ background: "var(--a-accent-soft)", color: "var(--a-accent)" }}><Icon name={icon} size={22} /></span>
      <span className="min-w-0"><span className="block font-semibold">{title}</span>{hint && <span className="a-muted block text-[12.5px]">{hint}</span>}</span>
    </>
  );
  if (href) return <a href={href} className="a-card a-action">{inner}</a>;
  return <button type="button" className="a-card a-action" onClick={onClick} disabled={disabled} style={disabled ? { opacity: 0.6 } : undefined}>{inner}</button>;
}

const ALERT_ICON: Record<string, IconName> = { info: "info", ok: "check", warn: "warn", bad: "warn" };
/** Inline message. role=alert for warn/bad. */
export function Alert({ tone = "info", title, children, action }: { tone?: "info" | "ok" | "warn" | "bad"; title?: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="a-alert" data-tone={tone} role={tone === "bad" || tone === "warn" ? "alert" : "status"}>
      <span className="mt-0.5"><Icon name={ALERT_ICON[tone]} size={18} /></span>
      <div className="min-w-0 flex-1">{title && <p className="font-semibold">{title}</p>}{children && <div>{children}</div>}</div>
      {action}
    </div>
  );
}
export const Callout = Alert;

/** Loading placeholder block(s). */
export function Skeleton({ h = 16, w = "100%", rows = 1, style }: { h?: number; w?: number | string; rows?: number; style?: CSSProperties }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="a-skel" style={{ height: h, width: i === rows - 1 && rows > 1 ? "70%" : w, ...style }} />)}
    </div>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  published: "ok", live: "ok", active: "ok", converted: "ok", complete: "ok", paid: "ok", success: "ok", new: "info",
  draft: "neutral", hidden: "neutral", archived: "neutral", inactive: "neutral",
  pending: "warn", follow_up: "warn", incomplete: "warn", duplicate: "warn", scheduled: "warn",
  failed: "bad", invalid: "bad", rejected: "bad", not_interested: "bad", error: "bad",
};
/** Coloured status chip; tone auto-picked from common status words, override with `tone`. */
export function StatusPill({ status, tone, children }: { status: string; tone?: Tone; children?: ReactNode }) {
  const t = tone ?? STATUS_TONE[status.toLowerCase().replace(/\s+/g, "_")] ?? "neutral";
  return <span className="a-badge" data-tone={t}><span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 99, background: "currentColor" }} />{children ?? status.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase())}</span>;
}

/** Definition list: label on the left, value on the right (stacked on phones). */
export function KeyValueList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="a-kv">
      {items.map((i) => (<div key={i.label} className="contents"><dt>{i.label}</dt><dd>{i.value ?? "-"}</dd></div>))}
    </dl>
  );
}

/** Row for search/actions above a table or list. */
export function Toolbar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return <div className="a-toolbar mb-3"><div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{left}</div>{right && <div className="flex flex-wrap items-center gap-2">{right}</div>}</div>;
}

/** Filters: toggle chips (onChip), selects (children) and a Clear button shown when any filter is active. */
export function FilterBar({ chips, onChip, children, activeCount = 0, onClear }: { chips?: { key: string; label: string; on: boolean }[]; onChip?: (k: string) => void; children?: ReactNode; activeCount?: number; onClear?: () => void }) {
  return (
    <div className="a-filterbar" role="group" aria-label="Filters">
      {children}
      {chips?.map((c) => <button key={c.key} type="button" className="a-chip" aria-pressed={c.on} onClick={() => onChip?.(c.key)}>{c.label}</button>)}
      {activeCount > 0 && onClear && <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={onClear}>Clear filters ({activeCount})</button>}
    </div>
  );
}
/** Pressable chip for FilterBar-style quick filters. */
export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="a-chip" aria-pressed={on} onClick={onClick}>{children}</button>;
}

/** Hover/focus tooltip around any focusable child. */
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const id = useId();
  return <span className="a-tip" aria-describedby={id}>{children}<span role="tooltip" id={id}>{text}</span></span>;
}
/** Small (?) next to a label; tap/focus shows the explanation. */
export function HelpHint({ text }: { text: string }) {
  return <Tooltip text={text}><button type="button" aria-label={`Help: ${text}`} className="a-muted inline-grid h-6 w-6 place-items-center rounded-full" style={{ background: "none", border: 0 }}><Icon name="help" size={16} /></button></Tooltip>;
}

/** Small "..." menu used for row actions. */
export function ActionMenu({ items, label = "More actions" }: { items: { label: string; onClick: () => void; danger?: boolean; hidden?: boolean }[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const d = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", d); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", d); document.removeEventListener("keydown", k); };
  }, [open]);
  const vis = items.filter((i) => !i.hidden);
  if (!vis.length) return null;
  return (
    <div className="relative inline-block" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="a-btn a-btn-ghost a-btn-icon" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Icon name="more" /></button>
      {open && <div role="menu" className="a-menu">{vis.map((i) => <button key={i.label} type="button" role="menuitem" style={i.danger ? { color: "var(--a-bad)" } : undefined} onClick={() => { setOpen(false); i.onClick(); }}>{i.label}</button>)}</div>}
    </div>
  );
}
