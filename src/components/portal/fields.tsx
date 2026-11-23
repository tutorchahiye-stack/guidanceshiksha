"use client";

import { useCallback, useId, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { BADGE_TEXT, type DocLevel } from "./constants";
import { Icon, type IconName } from "./Icon";
import type { FormValues } from "./types";
import { newPinValue } from "./utils";
import { passwordStrength } from "../../lib/password-policy";

export type FieldProps = {
  name: string;
  label: string;
  type?: string;
  options?: string[];
  icon?: IconName;
  full?: boolean;
  optional?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  pattern?: string;
  list?: string;
  /** Text of the empty first option of a select (default "Select"). */
  emptyLabel?: string;
  defaultValue?: string;
  /** Controlled mode (used where other fields depend on the value). */
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  extra?: InputHTMLAttributes<HTMLInputElement>;
  /** Password fields: show a live strength hint under the input. */
  strength?: boolean;
  children?: ReactNode;
};

/** Labelled form control (input / select / textarea) with the same markup and validation attributes as the original. */
export function Field(p: FieldProps) {
  const id = useId();
  const required = !p.optional && !p.readOnly;
  const isArea = p.type === "textarea";
  const [show, setShow] = useState(false);
  const [typed, setTyped] = useState("");
  const isPw = p.type === "password";
  const valueProps = p.value !== undefined ? { value: p.value, onChange: p.onChange } : { defaultValue: p.defaultValue ?? "", onChange: p.onChange };
  let control: ReactNode;
  if (p.type === "select") {
    control = (
      <select id={id} name={p.name} required={required} {...valueProps}>
        <option value="">{p.emptyLabel ?? "Select"}</option>
        {(p.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else if (isArea) {
    control = <textarea id={id} name={p.name} required={required} {...valueProps} />;
  } else {
    const onChange = isPw && p.strength ? (e: ChangeEvent<HTMLInputElement>) => { setTyped(e.target.value); p.onChange?.(e); } : valueProps.onChange;
    control = (
      <input id={id} name={p.name} type={isPw && show ? "text" : (p.type ?? "text")} required={required} placeholder={p.placeholder} pattern={p.pattern}
        list={p.list} readOnly={p.readOnly} {...valueProps} onChange={onChange as never} {...p.extra} style={isPw ? { paddingRight: 44 } : undefined} />
    );
  }
  return (
    <div className={isArea || p.full ? "full" : ""}>
      <label htmlFor={id}>{p.label}{p.optional || p.readOnly ? "" : <> <i aria-hidden="true">*</i></>}</label>
      {p.icon || isPw ? <div className="ico" style={isPw ? { position: "relative" } : undefined}>{p.icon && <Icon name={p.icon} />}{control}{isPw && (
        <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"} title={show ? "Hide password" : "Show password"}
          style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", width: 36, height: 36, display: "grid", placeItems: "center", background: "transparent", border: 0, cursor: "pointer", color: "inherit", opacity: 0.7, padding: 0 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{show && <path d="M3 3l18 18" />}
          </svg>
        </button>
      )}</div> : control}
      {isPw && p.strength && <PwHint value={typed} />}
    </div>
  );
}

function PwHint({ value }: { value: string }) {
  const s = passwordStrength(value);
  const colors = ["#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#15803d"];
  return (
    <div style={{ marginTop: 6 }} aria-live="polite">
      <div style={{ display: "flex", gap: 3 }} aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < s.score ? colors[s.score] : "rgba(128,128,128,.25)" }} />)}</div>
      <small style={{ display: "block", marginTop: 3, color: value ? colors[s.score] : undefined }}>{value ? <b>{s.label}. </b> : null}{s.hint}</small>
    </div>
  );
}

/** Inline error message under a form. */
export function FormError({ id, text }: { id?: string; text: string }) {
  return <p className="pt-err" id={id} role="alert" style={{ display: text ? "block" : "none" }}>{text}</p>;
}

export function Badge({ level }: { level: DocLevel }) {
  return <em className={`bd ${level}`}>{BADGE_TEXT[level]}</em>;
}

/* ---- Security pin (CAPTCHA stand-in) ---- */
export function usePin() {
  const [pin, setPin] = useState(newPinValue);
  const refresh = useCallback(() => setPin(newPinValue()), []);
  return { pin, refresh };
}

export function PinBox({ pin, onRefresh }: { pin: string; onRefresh: () => void }) {
  const id = useId();
  return (
    <div className="full">
      <label htmlFor={id}>Security Pin <i aria-hidden="true">*</i></label>
      <div className="pin">
        <b aria-label={`Security pin ${pin.split("").join(" ")}`}>{pin}</b>
        <button type="button" onClick={onRefresh} aria-label="Refresh pin"><Icon name="trend" /></button>
        <div className="ico"><Icon name="lock" /><input id={id} name="pin" placeholder="Enter Security Pin" required autoComplete="off" /></div>
      </div>
    </div>
  );
}

/** New password + confirm password pair. */
export function PasswordFields({ names = ["pw", "pw2"], full = false, labels = ["New Password", "Confirm Password"] }: { names?: [string, string] | string[]; full?: boolean; labels?: string[] }) {
  return (
    <>
      <Field name={names[0]} label={labels[0]} type="password" placeholder="Minimum 8 characters" extra={{ minLength: 8, autoComplete: "new-password" }} icon="lock" full={full} strength />
      <Field name={names[1]} label={labels[1]} type="password" icon="lock" full={full} extra={{ autoComplete: "new-password" }} />
    </>
  );
}

/** Submit handler that prevents default and passes the form values (like the original `bind`). */
export function onFormSubmit(cb: (d: FormValues, form: HTMLFormElement) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d: FormValues = {};
    new FormData(form).forEach((v, k) => { if (typeof v === "string") d[k] = v; });
    cb(d, form);
  };
}

/** Card header used on every portal screen. */
export function CardHead({ icon, title, extra }: { icon: IconName; title: string; extra?: ReactNode }) {
  return <div className="pt-h"><span className="ib"><Icon name={icon} /></span><h2>{title}</h2>{extra}</div>;
}
