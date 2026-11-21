"use client";
import { useId, useState } from "react";
import { Icon } from "./Icon";
import { submitLead } from "@/lib/lead-client";

type Props = {
  /** Kept for callers; the server resolves the site from the host. */
  siteKey?: string;
  courses: string[];
  /** Lead source label stored with the lead, e.g. "Home Updates". */
  source: string;
  /** pre-selected course */
  course?: string;
  /** context line, e.g. a college name (also sent as the lead message) */
  context?: string;
  submitLabel?: string;
  successText?: string;
};

const errStyle = { color: "#b3261e", fontSize: 12.5, marginTop: 2 } as const;

/** Public enquiry form: POSTs to /api/public/leads (offline queue + retry handled by lib/lead-client). */
export function EnquiryForm({ courses, source, course, context, submitLabel = "Submit", successText = "Thank you! Our team will contact you shortly." }: Props) {
  const uid = useId();
  const [done, setDone] = useState(false);
  const [queued, setQueued] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const id = (n: string) => `${uid}-${n}`;
  const fe = (n: string) => fields[n];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = e.currentTarget;
    const d = Object.fromEntries(new FormData(f)) as Record<string, string>;
    setBusy(true);
    setError("");
    setFields({});
    setDone(false);
    const res = await submitLead({
      name: d.name ?? "", mobile: d.phone ?? "", email: d.email, city: d.city, course: d.course || course || "",
      message: context ? `Enquiry about: ${context}` : undefined, consent: !!d.terms, source, website: d.website,
    });
    setBusy(false);
    if (res.ok) {
      f.reset();
      setQueued(!!res.queued);
      setDone(true);
    } else {
      setError(res.message);
      setFields(res.fields ?? {});
    }
  }

  return (
    <form className="enq" onSubmit={onSubmit} aria-label="Enquiry form" aria-busy={busy}>
      {context && <div className="ctx full">{context}</div>}
      <div>
        <label htmlFor={id("n")}>Name</label>
        <input id={id("n")} name="name" required autoComplete="name" disabled={busy} aria-invalid={fe("name") ? true : undefined} aria-describedby={fe("name") ? id("ne") : undefined} onChange={() => done && setDone(false)} />
        {fe("name") && <div id={id("ne")} role="alert" style={errStyle}>{fe("name")}</div>}
      </div>
      <div>
        <label htmlFor={id("p")}>Phone number</label>
        <input id={id("p")} name="phone" type="tel" inputMode="tel" required pattern="[0-9+\- ]{10,15}" title="10 to 15 digits" autoComplete="tel" disabled={busy} aria-invalid={fe("mobile") ? true : undefined} aria-describedby={fe("mobile") ? id("pe") : undefined} />
        {fe("mobile") && <div id={id("pe")} role="alert" style={errStyle}>{fe("mobile")}</div>}
      </div>
      <div>
        <label htmlFor={id("e")}>Email</label>
        <input id={id("e")} name="email" type="email" required autoComplete="email" disabled={busy} aria-invalid={fe("email") ? true : undefined} aria-describedby={fe("email") ? id("ee") : undefined} />
        {fe("email") && <div id={id("ee")} role="alert" style={errStyle}>{fe("email")}</div>}
      </div>
      <div>
        <label htmlFor={id("c")}>City</label>
        <input id={id("c")} name="city" required autoComplete="address-level2" disabled={busy} />
      </div>
      <div className="full">
        <label htmlFor={id("s")}>Course</label>
        <select id={id("s")} name="course" required defaultValue={course ?? ""} disabled={busy}>
          <option value="" disabled>Select course</option>
          {courses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {/* honeypot: hidden from people and assistive tech; bots fill it and are silently dropped */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor={id("w")}>Website</label>
        <input id={id("w")} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="tc2 full">
        <input type="checkbox" name="terms" required disabled={busy} />
        <span>I accept the <a href="/terms-and-conditions" target="_blank" rel="noopener">Terms &amp; Conditions</a> and <a href="/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>.</span>
      </label>
      {error && <div className="full" role="alert" style={{ background: "#fdecea", color: "#8c1d18", padding: 8, borderRadius: 9, fontSize: 14 }}>{error}</div>}
      <button className="btn full" type="submit" disabled={busy}>{busy ? "Sending..." : submitLabel} {!busy && <Icon n="arrow" />}</button>
      <div className="ok full" role="status" aria-live="polite" style={{ display: done ? "block" : "none" }}>
        {successText}{queued ? " We could not reach the server just now; your details are saved and will be sent automatically." : ""}
      </div>
    </form>
  );
}
