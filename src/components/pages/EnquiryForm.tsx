"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { useSitePath } from "@/lib/use-site-path";
import { submitLead } from "@/lib/lead-client";
import { Combobox, Consent, DEFAULT_CITIES, EmailField, PhoneField, cleanPhone, courseOptionGroups, emailError, phoneError, type OptionGroup } from "@/components/ui/EnquiryFields";
import "@/styles/home.css";

type Props = {
  courses?: string[];
  /** Every course of the site grouped by department (from the database). */
  courseGroups?: OptionGroup[];
  /** Delhi/NCR cities and areas (from the database). */
  cities?: string[];
  defaultCourse?: string;
  heading?: string;
  compact?: boolean;
  submitLabel?: string;
  /** Lead source label; defaults from the page path (Contact Page / College Enquiry / Exam Enquiry). */
  source?: string;
  /** "short" = name + mobile + course only. */
  variant?: "full" | "short";
};

function sourceFor(path: string): string {
  if (path.startsWith("/colleges/")) return `College Enquiry: ${path.split("/")[2]}`;
  if (path.startsWith("/exams/")) return `Exam Enquiry: ${path.split("/")[2]}`;
  if (path.startsWith("/contact")) return "Contact Page";
  if (path.startsWith("/blog/") || path.startsWith("/news/")) return `Article Enquiry: ${path.split("/")[2]}`;
  return `Page Enquiry: ${path}`;
}

/** Enquiry form for content pages (contact, college, exam and article pages): POSTs to /api/public/leads. */
export default function EnquiryForm({ courses = [], courseGroups, cities, defaultCourse = "", heading = "Send an enquiry", compact = false, submitLabel = "Submit enquiry", source, variant = "full" }: Props) {
  const id = useId();
  const path = useSitePath() ?? "";
  const short = variant === "short";
  const [done, setDone] = useState<null | { queued: boolean }>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [v, setV] = useState({ name: "", mobile: "", email: "", city: "", course: defaultCourse, message: "" });
  const set = (k: keyof typeof v) => (x: string) => setV((p) => ({ ...p, [k]: x }));
  const groups = useMemo(() => courseOptionGroups(courses, courseGroups), [courses, courseGroups]);
  const cityGroups = useMemo(() => [{ label: "", items: cities?.length ? cities : DEFAULT_CITIES }], [cities]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const errs: Record<string, string> = {};
    if (v.name.trim().length < 2) errs.name = "Please enter your name.";
    const pe = phoneError(v.mobile);
    if (pe) errs.mobile = pe;
    if (v.city.trim().length < 2) errs.city = "Please enter your city.";
    if (!short) { const ee = emailError(v.email); if (ee) errs.email = ee; }
    if (!f.get("consent")) errs.consent = "Please tick the box to continue.";
    setFields(errs);
    if (Object.keys(errs).length) { setError(""); return; }
    setBusy(true);
    setError("");
    const message = v.message.trim();
    const res = await submitLead({
      name: v.name.trim(), mobile: v.mobile, email: short ? undefined : v.email, city: v.city.trim(), course: v.course.trim(),
      message: [heading.startsWith("Enquire about") ? heading : "", message].filter(Boolean).join(" | ") || undefined,
      consent: true, source: source ?? sourceFor(path), website: String(f.get("website") ?? ""),
    });
    setBusy(false);
    if (res.ok) setDone({ queued: !!res.queued });
    else { setError(res.message); setFields(res.fields ?? {}); }
  }

  if (done) {
    return (
      <div role="status" className="eq-ok" style={{ padding: 18 }}>
        <p style={{ fontWeight: 700 }}>Thank you. Your enquiry has been noted.</p>
        <p style={{ marginTop: 4 }}>Our counsellor will contact you shortly. You can also call or WhatsApp us using the contact details on this page.</p>
        {done.queued && <p style={{ marginTop: 4 }}>We could not reach the server just now; your details are saved on this device and will be sent automatically.</p>}
      </div>
    );
  }

  const bad = (n: string) => fields[n];
  return (
    <form data-lead-form="contact-form" onSubmit={onSubmit} className="card" style={{ padding: 20 }} aria-labelledby={`${id}-h`} aria-busy={busy} noValidate>
      <h2 id={`${id}-h`} style={{ fontSize: 19, marginBottom: 14 }}>{heading}</h2>
      <div className={`eq ${compact || short ? "" : "eq-2"}`}>
        <div className="eq-f">
          <label className="eq-l" htmlFor={`${id}-name`}>Full name</label>
          <input id={`${id}-name`} name="name" className={`eq-in${bad("name") ? " eq-bad" : ""}`} autoComplete="name" placeholder="Your name" disabled={busy} value={v.name} onChange={(e) => set("name")(e.target.value)} aria-invalid={bad("name") ? true : undefined} />
          {bad("name") && <p className="eq-err" role="alert">{bad("name")}</p>}
        </div>
        <PhoneField id={`${id}-m`} value={v.mobile} onChange={(x) => set("mobile")(cleanPhone(x))} error={bad("mobile")} disabled={busy} />
        {!short && <EmailField id={`${id}-em`} value={v.email} onChange={set("email")} error={bad("email")} disabled={busy} />}
        <Combobox id={`${id}-course`} label="Course of interest" value={v.course} onChange={set("course")} groups={groups} placeholder="Search course, e.g. BTech" disabled={busy} />
        <Combobox id={`${id}-city`} label="City *" value={v.city} onChange={set("city")} groups={cityGroups} placeholder="Search your city / area" disabled={busy} autoComplete="address-level2" error={bad("city")} required />
        {!short && (
          <div className="eq-f eq-full">
            <label className="eq-l" htmlFor={`${id}-msg`}>Message (optional)</label>
            <textarea id={`${id}-msg`} name="message" rows={3} disabled={busy} className="eq-in" placeholder="Tell us how we can help" value={v.message} onChange={(e) => set("message")(e.target.value)} />
          </div>
        )}
        <div className="eq-hp" aria-hidden="true">
          <label htmlFor={`${id}-web`}>Website</label>
          <input id={`${id}-web`} name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <Consent id={`${id}-t`} disabled={busy}>
          I agree to be contacted about my enquiry and accept the <a href="/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>.
        </Consent>
        {bad("consent") && <p className="eq-err eq-full" role="alert">{bad("consent")}</p>}
        {error && <div className="eq-msg eq-full" role="alert">{error}</div>}
        <button type="submit" disabled={busy} className="btn eq-full" style={{ width: "100%" }}>{busy ? "Sending..." : submitLabel}</button>
      </div>
    </form>
  );
}
