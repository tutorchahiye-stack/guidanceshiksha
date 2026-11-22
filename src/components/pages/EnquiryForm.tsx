"use client";

import { useId, useState, type FormEvent } from "react";
import { useSitePath } from "@/lib/use-site-path";
import { submitLead } from "@/lib/lead-client";

type Props = {
  courses?: string[];
  defaultCourse?: string;
  heading?: string;
  compact?: boolean;
  submitLabel?: string;
  /** Lead source label; defaults from the page path (Contact Page / College Enquiry / Exam Enquiry). */
  source?: string;
};

const field =
  "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--navy,#0B2559)] focus:outline focus:outline-2 focus:outline-[var(--navy,#0B2559)] disabled:opacity-60";

function sourceFor(path: string): string {
  if (path.startsWith("/colleges/")) return `College Enquiry: ${path.split("/")[2]}`;
  if (path.startsWith("/exams/")) return `Exam Enquiry: ${path.split("/")[2]}`;
  if (path.startsWith("/contact")) return "Contact Page";
  return `Page Enquiry: ${path}`;
}

/** Enquiry form for content pages (contact, college and exam detail): POSTs to /api/public/leads. */
export default function EnquiryForm({ courses = [], defaultCourse = "", heading = "Send an enquiry", compact = false, submitLabel = "Submit enquiry", source }: Props) {
  const id = useId();
  const path = useSitePath() ?? "";
  const [done, setDone] = useState<null | { queued: boolean }>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const mobile = String(f.get("mobile") ?? "").replace(/\s|-/g, "");
    if (!/^(\+91|91|0)?[6-9]\d{9}$/.test(mobile)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      setFields({ mobile: "Please enter a valid 10-digit Indian mobile number." });
      return;
    }
    setBusy(true);
    setError("");
    setFields({});
    const message = String(f.get("message") ?? "").trim();
    const res = await submitLead({
      name: String(f.get("name") ?? ""), mobile, email: String(f.get("email") ?? ""), course: String(f.get("course") ?? ""),
      message: [heading.startsWith("Enquire about") ? heading : "", message].filter(Boolean).join(" | ") || undefined,
      consent: !!f.get("consent"), source: source ?? sourceFor(path), website: String(f.get("website") ?? ""),
    });
    setBusy(false);
    if (res.ok) setDone({ queued: !!res.queued });
    else { setError(res.message); setFields(res.fields ?? {}); }
  }

  if (done) {
    return (
      <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-5 text-sm text-green-900">
        <p className="font-semibold">Thank you. Your enquiry has been noted.</p>
        <p className="mt-1">Our counsellor will contact you shortly. You can also call or WhatsApp us using the contact details on this page.</p>
        {done.queued && <p className="mt-1">We could not reach the server just now; your details are saved on this device and will be sent automatically.</p>}
      </div>
    );
  }

  const bad = (n: string) => (fields[n] ? { "aria-invalid": true as const, "aria-describedby": `${id}-${n}-err` } : {});
  const msg = (n: string) => fields[n] && <p id={`${id}-${n}-err`} role="alert" className="mt-1 text-xs font-medium text-red-700">{fields[n]}</p>;
  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby={`${id}-h`} aria-busy={busy}>
      <h2 id={`${id}-h`} className="text-lg font-bold text-[var(--navy,#0B2559)]">{heading}</h2>
      <div className={`mt-4 grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
        <label className="block text-sm font-medium text-slate-700" htmlFor={`${id}-name`}>
          Full name
          <input id={`${id}-name`} name="name" type="text" required autoComplete="name" disabled={busy} className={field} placeholder="Your name" {...bad("name")} />
          {msg("name")}
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor={`${id}-mobile`}>
          Mobile number
          <input id={`${id}-mobile`} name="mobile" type="tel" required inputMode="tel" autoComplete="tel" disabled={busy} className={field} placeholder="10-digit mobile" {...bad("mobile")} />
          {msg("mobile")}
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor={`${id}-email`}>
          Email
          <input id={`${id}-email`} name="email" type="email" required autoComplete="email" disabled={busy} className={field} placeholder="you@example.com" {...bad("email")} />
          {msg("email")}
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor={`${id}-course`}>
          Course of interest
          {courses.length ? (
            <select id={`${id}-course`} name="course" defaultValue={defaultCourse} disabled={busy} className={field}>
              <option value="">Select a course</option>
              {courses.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          ) : (
            <input id={`${id}-course`} name="course" type="text" defaultValue={defaultCourse} disabled={busy} className={field} placeholder="e.g. B.Tech CSE" />
          )}
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor={`${id}-msg`}>
        Message
        <textarea id={`${id}-msg`} name="message" rows={4} disabled={busy} className={field} placeholder="Tell us how we can help" />
      </label>
      {/* honeypot */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor={`${id}-web`}>Website</label>
        <input id={`${id}-web`} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="mt-4 flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" name="consent" required disabled={busy} className="mt-0.5" />
        <span>I agree to be contacted about my enquiry and accept the <a className="underline" href="/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>.</span>
      </label>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[var(--accent,#E0243A)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy,#0B2559)] disabled:cursor-wait disabled:opacity-70 sm:w-auto">
        {busy ? "Sending..." : submitLabel}
      </button>
    </form>
  );
}
