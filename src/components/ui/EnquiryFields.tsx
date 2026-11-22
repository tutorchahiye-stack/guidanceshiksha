"use client";
/** Shared field widgets for the enquiry forms: fixed +91 phone, email with typo hints, searchable grouped combobox, consent checkbox. Styles: src/styles/home.css (.eq-*). */
import { useEffect, useMemo, useRef, useState } from "react";
import { fuzzyRank } from "@/lib/fuzzy";
import "@/styles/home.css";

export type OptionGroup = { label: string; items: string[] };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Fallback list used when a page does not pass cities loaded from the database. */
export const DEFAULT_CITIES = [
  "Delhi", "New Delhi", "Dwarka", "Rohini", "Janakpuri", "Pitampura", "Laxmi Nagar", "Saket", "Karol Bagh", "Najafgarh", "Narela", "Shahdara", "Mayur Vihar", "Vasant Kunj", "Uttam Nagar",
  "Noida", "Greater Noida", "Ghaziabad", "Gurugram", "Faridabad", "Sonipat", "Bahadurgarh", "Rohtak", "Meerut", "Jhajjar", "Palwal", "Panipat",
];

/* ------------------------------------------------------------------ phone */
export const cleanPhone = (v: string) => v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10})/, "").slice(0, 10);
export const phoneError = (v: string) => (/^[6-9]\d{9}$/.test(v) ? "" : "Enter a valid 10-digit mobile number (starts with 6-9).");

export function PhoneField({ id, value, onChange, error, disabled, label = "Mobile number" }: { id: string; value: string; onChange: (v: string) => void; error?: string; disabled?: boolean; label?: string }) {
  return (
    <div className="eq-f">
      <label className="eq-l" htmlFor={id}>{label}</label>
      <div className={`eq-ph${error ? " eq-bad" : ""}`}>
        <b aria-hidden="true">+91</b>
        <input id={id} name="mobile" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" placeholder="10-digit number" required disabled={disabled}
          value={value} onChange={(e) => onChange(cleanPhone(e.target.value))} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} />
      </div>
      {error && <p id={`${id}-e`} className="eq-err" role="alert">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ email */
const DOMAIN_FIX: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gnail.com": "gmail.com", "gmail.con": "gmail.com", "gmail.co": "gmail.com", "gmaill.com": "gmail.com", "gmail.cm": "gmail.com", "gmeil.com": "gmail.com", "gmali.com": "gmail.com",
  "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.con": "hotmail.com", "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yahoo.con": "yahoo.com", "yhoo.com": "yahoo.com",
  "outlok.com": "outlook.com", "outlook.con": "outlook.com", "iclod.com": "icloud.com", "icloud.con": "icloud.com", "rediffmai.com": "rediffmail.com",
};
export const emailFix = (v: string): string | null => {
  const m = /^([^@\s]+)@([^@\s]+)$/.exec(v.trim().toLowerCase());
  return m && DOMAIN_FIX[m[2]] ? `${m[1]}@${DOMAIN_FIX[m[2]]}` : null;
};
export const emailError = (v: string, required = true) => {
  const s = v.trim();
  if (!s) return required ? "Please enter your email address." : "";
  return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(s) ? "" : "Enter a valid email address, like name@example.com.";
};

export function EmailField({ id, value, onChange, error, disabled, required = true }: { id: string; value: string; onChange: (v: string) => void; error?: string; disabled?: boolean; required?: boolean }) {
  const fix = emailFix(value);
  return (
    <div className="eq-f">
      <label className="eq-l" htmlFor={id}>Email{required ? "" : " (optional)"}</label>
      <input id={id} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" required={required} disabled={disabled}
        className={`eq-in${error ? " eq-bad" : ""}`} value={value} onChange={(e) => onChange(e.target.value.trim())} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : fix ? `${id}-h` : undefined} />
      {error && <p id={`${id}-e`} className="eq-err" role="alert">{error}</p>}
      {!error && fix && <p id={`${id}-h`} className="eq-hint">Did you mean <button type="button" onClick={() => onChange(fix)}>{fix}</button>?</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ combobox */
/** Searchable single-select with optional groups. The typed text is kept as the value when no option is picked. */
export function Combobox({ id, label, value, onChange, groups, placeholder, error, disabled, required, autoComplete }: {
  id: string; label: string; value: string; onChange: (v: string) => void; groups: OptionGroup[]; placeholder?: string; error?: string; disabled?: boolean; required?: boolean; autoComplete?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const shown = useMemo(() => {
    const s = norm(q);
    let left = 120;
    const out: OptionGroup[] = [];
    for (const g of groups) {
      const gm = !!s && norm(g.label).includes(s);
      const items = (!s || gm ? g.items : fuzzyRank(q, g.items, (i) => [i], left)).slice(0, left);
      if (items.length) { out.push({ label: g.label, items }); left -= items.length; }
      if (left <= 0) break;
    }
    return out;
  }, [groups, q]);
  const flat = useMemo(() => shown.flatMap((g) => g.items), [shown]);

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);
  useEffect(() => { list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  const pick = (v: string) => { onChange(v); setQ(""); setOpen(false); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, flat.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && open && flat[active]) { e.preventDefault(); pick(flat[active]); }
    else if (e.key === "Escape") setOpen(false);
  };
  let n = -1;
  return (
    <div className="eq-f eq-cbx" ref={box}>
      <label className="eq-l" htmlFor={id}>{label}</label>
      <div style={{ position: "relative" }}>
        <input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-lb`} aria-autocomplete="list" aria-activedescendant={open && flat[active] ? `${id}-o${active}` : undefined}
          className={`eq-in${error ? " eq-bad" : ""}`} type="text" autoComplete={autoComplete ?? "off"} placeholder={open && value ? value : placeholder} required={required} disabled={disabled}
          value={open ? q : value} onFocus={() => { setQ(""); setActive(0); setOpen(true); }} onClick={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); onChange(e.target.value); setActive(0); setOpen(true); }} onKeyDown={onKey}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} />
        <span className="eq-chev" aria-hidden="true">&#9662;</span>
      </div>
      {open && (
        <ul className="eq-lb" id={`${id}-lb`} role="listbox" aria-label={label} ref={list}>
          {flat.length === 0 && <li className="eq-none" role="presentation">No match. Keep typing to use your own text.</li>}
          {shown.map((g) => (
            <li key={g.label} role="presentation">
              {g.label ? <div className="eq-gh" role="presentation">{g.label}</div> : null}
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }} role="group" aria-label={g.label}>
                {g.items.map((it) => { n += 1; const idx = n; return (
                  <li key={g.label + it} id={`${id}-o${idx}`} role="option" aria-selected={idx === active} className="eq-op" onPointerDown={(e) => { e.preventDefault(); pick(it); }} onMouseMove={() => setActive(idx)}>{it}</li>
                ); })}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {error && <p id={`${id}-e`} className="eq-err" role="alert">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ consent */
export function Consent({ id, disabled, children }: { id: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <label className="eq-cb eq-full" htmlFor={id}>
      <input id={id} className="eq-ci" type="checkbox" name="consent" required disabled={disabled} />
      <span>{children}</span>
    </label>
  );
}

/** Groups the flat `courses` (preferences) first, then the full grouped catalogue. */
export function courseOptionGroups(courses: string[], grouped?: OptionGroup[]): OptionGroup[] {
  if (!grouped?.length) return [{ label: "", items: courses }];
  const pref = courses.filter(Boolean);
  return [...(pref.length ? [{ label: "Popular choices", items: pref }] : []), ...grouped];
}
