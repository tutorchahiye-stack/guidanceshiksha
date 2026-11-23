"use client";
import { useId, useMemo, useState } from "react";
import { Icon } from "./Icon";
import { submitLead } from "@/lib/lead-client";
import { Combobox, Consent, DEFAULT_CITIES, EmailField, PhoneField, cleanPhone, courseOptionGroups, emailError, phoneError, type OptionGroup } from "./EnquiryFields";
import "@/styles/home.css";

type Props = {
  /** Kept for callers; the server resolves the site from the host. */
  siteKey?: string;
  /** Preferred / popular course names (shown first). Also the whole list when `courseGroups` is not given. */
  courses: string[];
  /** Every course of the site grouped by department (from the database). */
  courseGroups?: OptionGroup[];
  /** Delhi/NCR cities and areas (from the database). Falls back to a built-in list. */
  cities?: string[];
  /** Lead source label stored with the lead, e.g. "Home Updates". */
  source: string;
  /** pre-selected course */
  course?: string;
  /** context line, e.g. a college name (also sent as the lead message) */
  context?: string;
  submitLabel?: string;
  successText?: string;
  /** "short" = name + mobile + course only (compact placements). */
  variant?: "full" | "short";
};

/** Public enquiry form: POSTs to /api/public/leads (offline queue + retry handled by lib/lead-client). */
export function EnquiryForm({ courses, courseGroups, cities, source, course, context, submitLabel = "Submit", successText = "Thank you! Our team will contact you shortly.", variant = "full" }: Props) {
  const uid = useId();
  const short = variant === "short";
  const [done, setDone] = useState(false);
  const [queued, setQueued] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [v, setV] = useState({ name: "", mobile: "", email: "", city: "", course: course ?? "", message: "" });
  const set = (k: keyof typeof v) => (x: string) => { setV((p) => ({ ...p, [k]: x })); if (done) setDone(false); };
  const id = (n: string) => `${uid}-${n}`;
  const groups = useMemo(() => courseOptionGroups(courses, courseGroups), [courses, courseGroups]);
  const cityGroups = useMemo(() => [{ label: "", items: cities?.length ? cities : DEFAULT_CITIES }], [cities]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fd = new FormData(e.currentTarget);
    const errs: Record<string, string> = {};
    if (v.name.trim().length < 2) errs.name = "Please enter your name.";
    const pe = phoneError(v.mobile);
    if (pe) errs.mobile = pe;
    if (!short) { const ee = emailError(v.email); if (ee) errs.email = ee; }
    if (!v.city.trim()) errs.city = "Please choose or type your city.";
    if (!v.course.trim()) errs.course = "Please choose a course.";
    if (!fd.get("consent")) errs.consent = "Please tick the box to continue.";
    setFields(errs);
    if (Object.keys(errs).length) { setError(Object.values(errs)[0]); return; }
    setBusy(true);
    setError("");
    setDone(false);
    const res = await submitLead({
      name: v.name.trim(), mobile: v.mobile, email: short ? undefined : v.email, city: v.city.trim(), course: v.course.trim(),
      message: [context ? `Enquiry about: ${context}` : "", v.message.trim()].filter(Boolean).join(" | ") || undefined, consent: true, source: short ? `${source} (short)` : source, website: String(fd.get("website") ?? ""),
    });
    setBusy(false);
    if (res.ok) {
      setV({ name: "", mobile: "", email: "", city: "", course: course ?? "", message: "" });
      setQueued(!!res.queued);
      setDone(true);
      (e.target as HTMLFormElement | null)?.reset?.();
    } else {
      setError(res.message);
      setFields(res.fields ?? {});
    }
  }

  const bad = (n: string) => fields[n];
  return (
    <form data-lead-form="enquiry-form" className={`eq${short ? "" : " eq-2"}`} onSubmit={onSubmit} aria-label="Enquiry form" aria-busy={busy} noValidate>
      {context && <div className="eq-ctx eq-full">{context}</div>}
      <div className="eq-f">
        <label className="eq-l" htmlFor={id("n")}>Name</label>
        <input id={id("n")} name="name" className={`eq-in${bad("name") ? " eq-bad" : ""}`} autoComplete="name" placeholder="Your full name" disabled={busy} value={v.name} onChange={(e) => set("name")(e.target.value)} aria-invalid={bad("name") ? true : undefined} />
        {bad("name") && <p className="eq-err" role="alert">{bad("name")}</p>}
      </div>
      <PhoneField id={id("p")} value={v.mobile} onChange={(x) => set("mobile")(cleanPhone(x))} error={bad("mobile")} disabled={busy} />
      {!short && <EmailField id={id("e")} value={v.email} onChange={set("email")} error={bad("email")} disabled={busy} />}
      <div className={short ? "eq-full" : undefined}><Combobox id={id("city")} label="City *" value={v.city} onChange={set("city")} groups={cityGroups} placeholder="Search your city / area" error={bad("city")} disabled={busy} autoComplete="address-level2" /></div>
      <div className="eq-full">
        <Combobox id={id("c")} label="Course" value={v.course} onChange={set("course")} groups={groups} placeholder="Search course, e.g. BTech" error={bad("course")} disabled={busy} />
      </div>
      <div className="eq-f eq-full">
        <label className="eq-l" htmlFor={id("m")}>Message (optional)</label>
        <textarea id={id("m")} name="message" rows={2} disabled={busy} className="eq-in" placeholder="Tell us how we can help" value={v.message} onChange={(e) => set("message")(e.target.value)} />
      </div>
      <div className="eq-hp" aria-hidden="true">
        <label htmlFor={id("w")}>Website</label>
        <input id={id("w")} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <Consent id={id("t")} disabled={busy}>
        I agree to be contacted about my enquiry and accept the <a href="/terms-and-conditions" target="_blank" rel="noopener">Terms</a> and <a href="/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>.
      </Consent>
      {bad("consent") && <p className="eq-err eq-full" role="alert">{bad("consent")}</p>}
      {error && !Object.keys(fields).length && <div className="eq-msg eq-full" role="alert">{error}</div>}
      <button className="btn eq-full" type="submit" disabled={busy}>{busy ? "Sending..." : submitLabel} {!busy && <Icon n="arrow" />}</button>
      {done && (
        <div className="eq-ok eq-full" role="status" aria-live="polite">
          {successText}{queued ? " We could not reach the server just now; your details are saved and will be sent automatically." : ""}
        </div>
      )}
    </form>
  );
}
