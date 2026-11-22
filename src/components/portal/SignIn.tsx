"use client";

import { useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "./api";
import { usePortal } from "./context";
import { DocStrip } from "./DocList";
import { CardHead, Field, FormError, PinBox, onFormSubmit, usePin } from "./fields";
import { Icon } from "./Icon";
import { resumeRoute } from "./flow";
import { go } from "./router";
import type { PortalState } from "./types";

export function SignIn() {
  const { store, toast } = usePortal();
  const { pin, refresh } = usePin();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const flash = store.takeFlash();
    if (flash) toast(flash);
  }, [store, toast]);

  const submit = onFormSubmit(async (d) => {
    if (d.pin !== pin) { setError("Security Pin is incorrect."); refresh(); return; }
    setBusy(true); setError("");
    try {
      const s = await apiFetch<PortalState>("/api/student/login", { method: "POST", body: { identifier: d.email, password: d.pw } });
      store.setSession(s);
      go(resumeRoute({ ...s.user, app: s.app }));
    } catch (e) {
      setBusy(false); refresh();
      if (e instanceof ApiClientError) {
        const det = e.details as { needsVerification?: boolean; mobile?: string } | undefined;
        if (det?.needsVerification && det.mobile) {
          // account exists but the mobile was never verified: send a fresh OTP and continue on the verification screen
          const r = await apiFetch<{ resendInSec: number; devOtp?: string }>("/api/student/resend-otp", { method: "POST", body: { mobile: det.mobile } }).catch(() => null);
          store.setPending({ mobile: det.mobile, devOtp: r?.devOtp, resendInSec: r?.resendInSec ?? 30 });
          go("verify");
          return;
        }
        setError(e.status === 401 ? "Invalid email id or password." : e.message);
      } else setError("Could not sign in. Please try again.");
    }
  });

  return (
    <>
      <div className="pt-grid">
        <aside className="card pt-side">
          <h3><Icon name="shield" /> Important Instructions</h3>
          <ul className="pt-ul">
            <li><Icon name="lock" /><span><b>Password Confidentiality</b>Keeping your password safe is your responsibility.</span></li>
            <li><Icon name="shield" /><span><b>Beware of Phishing</b>Never share your password or OTP with anyone.</span></li>
            <li><Icon name="users" /><span><b>Session Security</b>After finishing, click Logout and close the window.</span></li>
          </ul>
          <p className="caution"><b>Note:</b> Use the email id and password you created while registering.</p>
        </aside>
        <div className="card pt-card">
          <CardHead icon="lock" title="Registered Candidates Sign-In" extra={<span className="pt-tag">Secure Login</span>} />
          <form className="enq nolead" onSubmit={submit}>
            <Field name="email" label="Email Id" type="email" icon="mail" full extra={{ autoComplete: "username" }} />
            <Field name="pw" label="Password" type="password" icon="lock" full extra={{ autoComplete: "current-password" }} />
            <PinBox pin={pin} onRefresh={refresh} />
            <div className="full pt-links"><a href="#/forgot">Forgot Password?</a><i /><a href="#/forgotid">Forgot Login Id?</a></div>
            <button className="btn ghost full" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button>
            <FormError text={error} />
          </form>
          <div className="pt-new">
            <span className="ib"><Icon name="userplus" /></span>
            <div><b>New Candidate Registration</b><span>Apply for the first time</span></div>
            <a className="btn pulse pt-primary" href="#/signup">New Registration <Icon name="arrow" /></a>
          </div>
        </div>
      </div>
      <DocStrip />
    </>
  );
}
