"use client";

import { useCallback, useId, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { BADGE_TEXT, type DocLevel } from "./constants";
import { Icon, type IconName } from "./Icon";
import type { FormValues } from "./types";
import { newPinValue } from "./utils";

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
  children?: ReactNode;
};

/** Labelled form control (input / select / textarea) with the same markup and validation attributes as the original. */
export function Field(p: FieldProps) {
  const id = useId();
  const required = !p.optional && !p.readOnly;
  const isArea = p.type === "textarea";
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
    control = (
      <input id={id} name={p.name} type={p.type ?? "text"} required={required} placeholder={p.placeholder} pattern={p.pattern}
        list={p.list} readOnly={p.readOnly} {...valueProps} {...p.extra} />
    );
  }
  return (
    <div className={isArea || p.full ? "full" : ""}>
      <label htmlFor={id}>{p.label}{p.optional || p.readOnly ? "" : <> <i aria-hidden="true">*</i></>}</label>
      {p.icon ? <div className="ico"><Icon name={p.icon} />{control}</div> : control}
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
      <Field name={names[0]} label={labels[0]} type="password" placeholder="Minimum 8 characters" extra={{ minLength: 8 }} icon="lock" full={full} />
      <Field name={names[1]} label={labels[1]} type="password" icon="lock" full={full} />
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
