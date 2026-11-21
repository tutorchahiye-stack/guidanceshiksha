"use client";

import { useState } from "react";
import { apiFetch } from "./api";
import { GENDERS } from "./constants";
import { usePortal } from "./context";
import { CardHead, Field, FormError, PinBox, onFormSubmit, usePin } from "./fields";
import { go, Redirect } from "./router";

/** Sign-up form (candidate + login details). Requires the instructions to have been accepted; then verifies the mobile by OTP. */
export function SignUp() {
  const { store } = usePortal();
  const { pin, refresh } = usePin();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!store.agreed()) return <Redirect to="instructions" />;

  const submit = onFormSubmit(async (d) => {
    const email = d.email.trim().toLowerCase();
    if (d.pin !== pin) { setError("Security Pin is incorrect."); refresh(); return; }
    if (d.pw !== d.pw2) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      const r = await apiFetch<{ mobile: string; resendInSec: number; devOtp?: string }>("/api/student/register", {
        method: "POST",
        body: { name: d.name, father: d.father, mother: d.mother, dob: d.dob, gender: d.gender, mobile: d.mobile, email, password: d.pw },
      });
      store.setPending({ mobile: r.mobile, devOtp: r.devOtp, resendInSec: r.resendInSec });
      go("verify");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not register. Please try again."); refresh(); setBusy(false); }
  });

  return (
    <div className="card pt-card pt-wide">
      <CardHead icon="userplus" title="Sign Up Form" />
      <form className="enq nolead" onSubmit={submit}>
        <Field name="name" label="Candidate Name" icon="user" />
        <Field name="father" label="Father Name" icon="user" />
        <Field name="mother" label="Mother Name" icon="user" />
        <Field name="dob" label="Date of Birth" type="date" extra={{ max: new Date().toISOString().slice(0, 10), min: "1960-01-01" }} />
        <Field name="gender" label="Gender" type="select" options={GENDERS} />
        <Field name="mobile" label="Mobile No (+91)" type="tel" pattern="[0-9]{10}" placeholder="10-digit mobile number" icon="phone" extra={{ inputMode: "numeric", maxLength: 10, autoComplete: "tel-national", title: "Enter a 10-digit mobile number" }} />
        <Field name="email" label="Email Id (your login id)" type="email" icon="mail" extra={{ inputMode: "email", autoComplete: "email" }} />
        <Field name="pw" label="Choose Password" type="password" placeholder="Minimum 8 characters" extra={{ minLength: 8 }} icon="lock" />
        <Field name="pw2" label="Confirm Password" type="password" icon="lock" />
        <PinBox pin={pin} onRefresh={refresh} />
        <button className="btn full" type="submit" disabled={busy}>{busy ? "Sending OTP…" : "Submit"}</button>
        <FormError text={error} />
        <p className="caution full">Please enter a valid mobile number and email address – all updates will be sent there. An OTP will be sent to your mobile to verify it.</p>
      </form>
    </div>
  );
}
