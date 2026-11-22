"use client";

import { useState } from "react";
import { apiFetch } from "./api";
import { usePortal } from "./context";
import { CardHead, Field, FormError, onFormSubmit } from "./fields";
import { resumeRoute } from "./flow";
import { DevOtpHint, useCountdown } from "./Otp";
import { go, Redirect } from "./router";
import type { PortalState } from "./types";
import { maskMobile } from "./utils";

/** Mobile OTP verification after sign-up (or after a sign-in attempt with an unverified mobile). Signs the candidate in on success. */
export function VerifyOtp() {
  const { store } = usePortal();
  const pending = store.pending;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [devOtp, setDevOtp] = useState(pending?.devOtp);
  const { left, restart } = useCountdown(pending?.resendInSec ?? 30);
  if (!pending) return <Redirect to="login" />;

  const submit = onFormSubmit(async (d) => {
    setBusy(true); setError("");
    try {
      const s = await apiFetch<PortalState>("/api/student/verify-otp", { method: "POST", body: { mobile: pending.mobile, code: d.otp.trim() } });
      store.setSession(s); store.setPending(null);
      go(s.app.paid ? "dashboard" : store.agreed() ? resumeRoute({ ...s.user, app: s.app }) : "instructions");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not verify the OTP."); setBusy(false); }
  });

  const resend = async () => {
    setError("");
    try {
      const r = await apiFetch<{ resendInSec: number; devOtp?: string }>("/api/student/resend-otp", { method: "POST", body: { mobile: pending.mobile } });
      setDevOtp(r.devOtp); restart(r.resendInSec);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not resend the OTP."); }
  };

  return (
    <div className="card pt-card pt-wide pt-narrow">
      <CardHead icon="shield" title="Verify Mobile Number" />
      <form className="enq nolead" onSubmit={submit}>
        <p className="caution full">An OTP has been sent to {maskMobile(pending.mobile)}. It is valid for 10 minutes. Never share it with anyone.</p>
        <DevOtpHint otp={devOtp} />
        <Field name="otp" label="Enter OTP" pattern="[0-9]{6}" full placeholder="6-digit OTP" extra={{ inputMode: "numeric", maxLength: 6, autoComplete: "one-time-code" }} />
        <button className="btn full" type="submit" disabled={busy}>{busy ? "Verifying…" : "Verify & Continue"}</button>
        <FormError text={error} />
        <div className="full pt-links">
          <button type="button" className="btn ghost pt-sm" disabled={left > 0} onClick={resend}>{left > 0 ? `Resend OTP in ${left}s` : "Resend OTP"}</button>
          <i /><a href="#/signup">Change details</a>
        </div>
      </form>
    </div>
  );
}
