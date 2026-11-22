"use client";

import { useMemo, useState, type ReactNode } from "react";
import "@/styles/colleges.css";

/** Collapsible filter group (native <details>: works without JS state, keyboard accessible). */
export function FilterGroup({ title, count = 0, open = false, children }: { title: string; count?: number; open?: boolean; children: ReactNode }) {
  return (
    <details open={open || count > 0}>
      <summary>
        <span>{title}{count > 0 && <em>{count}</em>}</span>
      </summary>
      <div className="cf-b">{children}</div>
    </details>
  );
}

export type Opt = { v: string; label: string; n?: number };

export function CheckList({ idp, options, value, onChange, scroll }: { idp: string; options: Opt[]; value: string[]; onChange: (v: string[]) => void; scroll?: boolean }) {
  return (
    <ul className={scroll ? "cf-scroll" : undefined}>
      {options.map((o) => {
        const on = value.includes(o.v);
        const id = `${idp}-${o.v.replace(/[^a-z0-9]/gi, "_")}`;
        return (
          <li key={o.v}>
            <label htmlFor={id} className="cf-opt">
              <input id={id} type="checkbox" checked={on} onChange={() => onChange(on ? value.filter((x) => x !== o.v) : [...value, o.v])} />
              <span>{o.label}{o.n != null && <small> ({o.n})</small>}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** Searchable multi-select: type to filter, tap to add, chips to remove. */
export function MultiPick({ idp, options, value, onChange, placeholder }: { idp: string; options: Opt[]; value: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [t, setT] = useState("");
  const shown = useMemo(() => {
    const s = t.trim().toLowerCase();
    return options.filter((o) => !value.includes(o.v) && (!s || o.label.toLowerCase().includes(s))).slice(0, 40);
  }, [options, value, t]);
  return (
    <div>
      <label htmlFor={`${idp}-s`} className="sr-only">{placeholder}</label>
      <input id={`${idp}-s`} type="search" className="cf-in" value={t} onChange={(e) => setT(e.target.value)} placeholder={placeholder} autoComplete="off" />
      {value.length > 0 && (
        <ul className="cx-chips" aria-label="Selected">
          {value.map((v) => (
            <li key={v}><button type="button" className="cx-x" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`}><span>{v}</span><span aria-hidden="true">×</span></button></li>
          ))}
        </ul>
      )}
      <ul className="cf-scroll" style={{ marginTop: 6 }} aria-label="Options">
        {shown.map((o) => (
          <li key={o.v}><button type="button" className="cf-add" onClick={() => onChange([...value, o.v])}><b aria-hidden="true">+</b><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{o.label}{o.n != null && <small style={{ color: "var(--muted)" }}> ({o.n})</small>}</span></button></li>
        ))}
        {shown.length === 0 && <li style={{ padding: "6px 4px", fontSize: 13.5, color: "var(--muted)" }}>No match</li>}
      </ul>
    </div>
  );
}
