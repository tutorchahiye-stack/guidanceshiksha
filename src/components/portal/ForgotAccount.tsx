"use client";

import { useState } from "react";
import { apiFetch } from "./api";
import { usePortal } from "./context";
import { CardHead, Field, FormError, PasswordFields, PinBox, onFormSubmit, usePin } from "./fields";
import { DevOtpHint, useCountdown } from "./Otp";
import { go } from "./router";
import { maskMobile } from "./utils";

type Found = { email: string; mobile: string; devOtp?: string };

/** Forgot password: email + mobile + pin, then OTP + new password. */
export function ForgotPassword() {
  const { pin, refresh } = usePin();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<Found | null>(null);

  const find = onFormSubmit(async (d) => {
    if (d.pin !== pin) { setError("Security Pin is incorrect."); refresh(); return; }
    setBusy(true); setError("");
    try {
      const r = await apiFetch<{ devOtp?: string }>("/api/student/forgot-password", { method: "POST", body: { email: d.email, mobile: d.mobile } });
      setFound({ email: d.email, mobile: d.mobile, devOtp: r.devOtp });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send the OTP."); refresh(); }
    setBusy(false);
  });

  if (found) return <ResetPassword found={found} />;

  return (
    <div className="card pt-card pt-wide pt-narrow">
      <CardHead icon="lock" title="Forgot Password" />
      <form className="enq nolead" onSubmit={find}>
        <Field name="email" label="Registered Email Id" type="email" icon="mail" full />
        <Field name="mobile" label="Registered Mobile No." type="tel" pattern="[0-9]{10}" icon="phone" full />
        <PinBox pin={pin} onRefresh={refresh} />
        <button className="btn full" type="submit" disabled={busy}>{busy ? "Sending…" : "Send OTP"}</button>
        <FormError text={error} />
        <a className="pt-back full" href="#/login">← Back to Sign-In</a>
      </form>
    </div>
  );
}

function ResetPassword({ found }: { found: Found }) {
  const { store } = usePortal();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [devOtp, setDevOtp] = useState(found.devOtp);
  const { left, restart } = useCountdown(30);

  const submit = onFormSubmit(async (x) => {
    if (x.pw !== x.pw2) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      await apiFetch("/api/student/reset-password", { method: "POST", body: { mobile: found.mobile, code: x.otp.trim(), password: x.pw } });
      store.setFlash("Password reset successful. Please sign in."); go("login");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not reset the password."); setBusy(false); }
  });

  const resend = async () => {
    setError("");
    try {
      const r = await apiFetch<{ devOtp?: string }>("/api/student/forgot-password", { method: "POST", body: { email: found.email, mobile: found.mobile } });
      setDevOtp(r.devOtp); restart(30);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not resend the OTP."); }
  };

  return (
    <div className="card pt-card pt-wide pt-narrow">
      <CardHead icon="lock" title="Reset Password" />
      <form className="enq nolead" onSubmit={submit}>
        <p className="caution full">If the details match a registered candidate, an OTP has been sent to {maskMobile(found.mobile)}.</p>
        <DevOtpHint otp={devOtp} />
        <Field name="otp" label="Enter OTP" pattern="[0-9]{6}" full placeholder="6-digit OTP" extra={{ inputMode: "numeric", maxLength: 6, autoComplete: "one-time-code" }} />
        <PasswordFields />
        <button className="btn full" type="submit" disabled={busy}>{busy ? "Resetting…" : "Reset Password"}</button>
        <FormError text={error} />
        <div className="full pt-links">
          <button type="button" className="btn ghost pt-sm" disabled={left > 0} onClick={resend}>{left > 0 ? `Resend OTP in ${left}s` : "Resend OTP"}</button>
        </div>
      </form>
    </div>
  );
}

/** Forgot login id: find the (masked) email id by registered mobile number. */
export function ForgotLoginId() {
  const { pin, refresh } = usePin();
  const [error, setError] = useState("");
  const [found, setFound] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = onFormSubmit(async (d) => {
    if (d.pin !== pin) { setError("Security Pin is incorrect."); refresh(); return; }
    setBusy(true); setError("");
    try {
      const r = await apiFetch<{ loginId: string }>("/api/student/forgot-login-id", { method: "POST", body: { mobile: d.mobile } });
      setFound(r.loginId);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not look up the login id."); setFound(""); refresh(); }
    setBusy(false);
  });

  return (
    <div className="card pt-card pt-wide pt-narrow">
      <CardHead icon="user" title="Forgot Login Id" />
      <form className="enq nolead" onSubmit={submit}>
        <Field name="mobile" label="Registered Mobile No." type="tel" pattern="[0-9]{10}" icon="phone" full />
        <PinBox pin={pin} onRefresh={refresh} />
        <button className="btn full" type="submit" disabled={busy}>{busy ? "Searching…" : "Find My Login Id"}</button>
        <FormError text={error} />
        <a className="pt-back full" href="#/login">← Back to Sign-In</a>
        {found && <p className="caution full">Your login id is <b>{found}</b>. Use the email id you registered with.</p>}
      </form>
    </div>
  );
}
