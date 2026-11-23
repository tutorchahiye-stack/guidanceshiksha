"use client";

import { useEffect, useRef, useState } from "react";
import { attachLeadDraft } from "@/lib/use-lead-draft";
import { getAttribution, getSessionId } from "@/lib/utm";
import { apiFetch } from "./api";
import { usePortal } from "./context";
import { CardHead, Field, FormError, PinBox, onFormSubmit, usePin } from "./fields";
import { go } from "./router";

/**
 * Step 1: create the account with the basic details only (name, mobile, e-mail, password) and verify the mobile by OTP.
 * Everything typed here is also kept as an incomplete lead (lead draft "registration"), even if the OTP is never entered.
 */
export function SignUp() {
  const { store } = usePortal();
  const { pin, refresh } = usePin();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => (form.current ? attachLeadDraft(form.current, "registration") : undefined), []);

  const submit = onFormSubmit(async (d) => {
    const email = d.email.trim().toLowerCase();
    if (d.pin !== pin) { setError("Security Pin is incorrect."); refresh(); return; }
    if (d.pw !== d.pw2) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      const r = await apiFetch<{ mobile: string; resendInSec: number; devOtp?: string }>("/api/student/register", {
        method: "POST",
        body: { name: d.name, mobile: d.mobile, email, password: d.pw, sessionId: getSessionId(), utm: getAttribution(), pageUrl: window.location.href },
      });
      store.setPending({ mobile: r.mobile, devOtp: r.devOtp, resendInSec: r.resendInSec });
      go("verify");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not register. Please try again."); refresh(); setBusy(false); }
  });

  return (
    <div className="card pt-card pt-wide">
      <CardHead icon="userplus" title="Create Your Account" extra={<em>Step 1 of 3</em>} />
      <ol className="cs-steps" aria-label="Registration steps">
        <li className="now"><span>1</span><b>Basic details</b></li><li><span>2</span><b>Verify OTP</b></li><li><span>3</span><b>Instructions</b></li><li><span>4</span><b>Course</b></li><li><span>5</span><b>Your details</b></li>
      </ol>
      <form className="enq nolead" onSubmit={submit} ref={form}>
        <Field name="name" label="Candidate Name" icon="user" extra={{ autoComplete: "name" }} />
        <Field name="mobile" label="Mobile No (+91)" type="tel" pattern="[0-9]{10}" placeholder="10-digit mobile number" icon="phone" extra={{ inputMode: "numeric", maxLength: 10, autoComplete: "tel-national", title: "Enter a 10-digit mobile number" }} />
        <Field name="email" label="Email Id (your login id)" type="email" icon="mail" full extra={{ inputMode: "email", autoComplete: "email" }} />
        <Field name="pw" label="Choose Password" type="password" placeholder="Minimum 8 characters" extra={{ minLength: 8, autoComplete: "new-password" }} icon="lock" strength />
        <Field name="pw2" label="Confirm Password" type="password" icon="lock" extra={{ autoComplete: "new-password" }} />
        <PinBox pin={pin} onRefresh={refresh} />
        <button className="btn full" type="submit" disabled={busy}>{busy ? "Sending OTP…" : "Send OTP"}</button>
        <FormError text={error} />
        <p className="caution full">Only three details are needed now. Please enter a valid mobile number and email address, as all updates are sent there. An OTP will be sent to your mobile. Course, parents&apos; details and documents come next, and you can save and continue later.</p>
      </form>
    </div>
  );
}
