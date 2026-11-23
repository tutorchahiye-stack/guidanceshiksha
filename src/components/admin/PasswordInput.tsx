"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { passwordStrength } from "@/lib/password-policy";

const COLORS = ["#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#15803d"];

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}

/** Live strength hint under a new-password field (a guide only: the server enforces the real policy). */
export function PasswordHint({ value, min = 10, context }: { value: string; min?: number; context?: (string | null | undefined)[] }) {
  if (!value) return <p className="a-muted" style={{ fontSize: 12, marginTop: 4 }}>Use {min}+ characters with letters, numbers and a symbol. Avoid common passwords.</p>;
  const s = passwordStrength(value, { min, context });
  return (
    <div style={{ marginTop: 6 }} aria-live="polite">
      <div style={{ display: "flex", gap: 3 }} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < s.score ? COLORS[s.score] : "rgba(128,128,128,.25)" }} />)}
      </div>
      <p style={{ fontSize: 12, marginTop: 4, color: COLORS[s.score] }}><b>{s.label}.</b> <span className="a-muted">{s.hint}</span></p>
    </div>
  );
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { hint?: boolean; minLen?: number; context?: (string | null | undefined)[] };

/** Password input with an accessible show/hide toggle (and optional strength hint). Drop-in for `<input className="a-input" type="password">`. */
export function PasswordInput({ hint, minLen, context, className = "a-input", style, ...rest }: Props) {
  const [show, setShow] = useState(false);
  const hid = useId();
  return (
    <>
      <div style={{ position: "relative" }}>
        <input {...rest} className={className} type={show ? "text" : "password"} style={{ ...style, paddingRight: 42 }} aria-describedby={hint ? hid : rest["aria-describedby"]} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"} title={show ? "Hide password" : "Show password"}
          style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", width: 36, height: 36, display: "grid", placeItems: "center", background: "transparent", border: 0, borderRadius: 8, cursor: "pointer", color: "inherit", opacity: 0.7 }}>
          <EyeIcon off={show} />
        </button>
      </div>
      {hint && <div id={hid}><PasswordHint value={String(rest.value ?? "")} min={minLen} context={context} /></div>}
    </>
  );
}
