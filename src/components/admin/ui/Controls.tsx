"use client";
import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

/* ---------- Button ---------- */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: IconName;
  className?: string;
};

/** The one button. `loading` disables it and shows a spinner. Default type is "button". */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = "secondary", size = "md", loading, icon, className = "", children, disabled, type = "button", ...rest }, ref) {
  const v = variant === "primary" ? "a-btn-primary" : variant === "ghost" ? "a-btn-ghost" : variant === "danger" ? "a-btn-danger" : "";
  const sz = size === "sm" ? "a-btn-sm" : size === "lg" ? "a-btn-lg" : "";
  return (
    <button ref={ref} type={type} data-variant={variant} className={`a-btn ${v} ${sz} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className="a-spin" aria-hidden="true" /> : icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </button>
  );
});

/** Icon-only button. `label` is required for screen readers and the tooltip. */
export function IconButton({ icon, label, size = "md", variant = "ghost", ...rest }: Omit<ButtonProps, "children" | "icon" | "loading"> & { icon: IconName; label: string }) {
  const v = variant === "primary" ? "a-btn-primary" : variant === "ghost" ? "a-btn-ghost" : variant === "danger" ? "a-btn-danger" : "";
  return (
    <button type="button" aria-label={label} title={label} className={`a-btn a-btn-icon ${v} ${size === "sm" ? "a-btn-sm" : ""}`} {...rest}>
      <Icon name={icon} size={size === "sm" ? 16 : 18} />
    </button>
  );
}

/* ---------- Field wrapper ---------- */
type RowProps = { label: string; help?: string; error?: string; required?: boolean; children: (id: string, aria: { "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode; htmlFor?: string };

/** Label + control + help text + error. Children is a render function so ids/aria stay wired. */
export function FormRow({ label, help, error, required, children, htmlFor }: RowProps) {
  const gen = useId();
  const id = htmlFor ?? gen;
  const hid = `${id}-d`;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="a-label">{label}{required && <span className="a-req" aria-hidden="true">*</span>}</label>
      {children(id, { "aria-describedby": help || error ? hid : undefined, "aria-invalid": error ? true : undefined })}
      {error ? <p id={hid} role="alert" className="a-err">{error}</p> : help ? <p id={hid} className="a-help">{help}</p> : null}
    </div>
  );
}

type FieldWrap = { label?: string; help?: string; error?: string };

/** Text input. Pass `label` to get a full FormRow, or omit to use bare. */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldWrap>(function Input({ label, help, error, className = "", required, ...rest }, ref) {
  if (!label) return <input ref={ref} className={`a-input ${className}`} aria-invalid={error ? true : undefined} required={required} {...rest} />;
  return <FormRow label={label} help={help} error={error} required={required}>{(id, a) => <input ref={ref} id={id} className={`a-input ${className}`} required={required} {...a} {...rest} />}</FormRow>;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrap>(function Textarea({ label, help, error, className = "", required, ...rest }, ref) {
  if (!label) return <textarea ref={ref} className={`a-textarea ${className}`} aria-invalid={error ? true : undefined} required={required} {...rest} />;
  return <FormRow label={label} help={help} error={error} required={required}>{(id, a) => <textarea ref={ref} id={id} className={`a-textarea ${className}`} required={required} {...a} {...rest} />}</FormRow>;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldWrap & { options?: readonly (string | { value: string; label: string })[] }>(function Select({ label, help, error, className = "", required, options, children, ...rest }, ref) {
  const body = options ? options.map((o) => { const v = typeof o === "string" ? o : o.value; return <option key={v} value={v}>{typeof o === "string" ? o : o.label}</option>; }) : children;
  if (!label) return <select ref={ref} className={`a-select ${className}`} aria-invalid={error ? true : undefined} required={required} {...rest}>{body}</select>;
  return <FormRow label={label} help={help} error={error} required={required}>{(id, a) => <select ref={ref} id={id} className={`a-select ${className}`} required={required} {...a} {...rest}>{body}</select>}</FormRow>;
});

/** On/off toggle with label and optional help. */
export function Switch({ checked, onChange, label, help, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; help?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-h-[40px] items-start gap-3">
      <input id={id} type="checkbox" role="switch" className="a-switch mt-0.5" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} aria-describedby={help ? `${id}-d` : undefined} />
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block font-medium">{label}</span>
        {help && <span id={`${id}-d`} className="a-help block">{help}</span>}
      </label>
    </div>
  );
}

export function Checkbox({ checked, onChange, label, help, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; help?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-h-[40px] items-start gap-2.5 py-2">
      <input id={id} type="checkbox" className="a-check mt-0.5" style={{ width: 18, height: 18 }} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id} className="min-w-0 cursor-pointer"><span className="block">{label}</span>{help && <span className="a-help block">{help}</span>}</label>
    </div>
  );
}

export function RadioGroup<V extends string>({ name, value, onChange, options, legend }: { name: string; value: V; onChange: (v: V) => void; options: { value: V; label: string; help?: string }[]; legend?: string }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      {legend && <legend className="a-label mb-1 p-0">{legend}</legend>}
      {options.map((o) => (
        <label key={o.value} className="a-radio">
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span className="min-w-0"><span className="block">{o.label}</span>{o.help && <span className="a-help block">{o.help}</span>}</span>
        </label>
      ))}
    </fieldset>
  );
}
