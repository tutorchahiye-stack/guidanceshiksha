"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, errMsg } from "./api";
import { PasswordInput } from "./PasswordInput";
import { FormField } from "./ui";

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="a-login h-full overflow-y-auto">
      <aside className="a-login-art" aria-hidden="true">
        <span className="a-logo a-logo-lg">E</span>
        <h2>One panel for all three sites</h2>
        <p>Leads, colleges, content and applications, managed in one calm place.</p>
        <ul><li>Fast lead follow-up</li><li>Content and SEO in a few clicks</li><li>Role-based, audited access</li></ul>
      </aside>
      <div className="a-login-form">
        <div className="a-card w-full max-w-sm p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="a-logo lg:hidden">E</span>
            <div><h1 className="a-h1">{title}</h1><p className="a-muted">{subtitle}</p></div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginForm({ notice }: { notice?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [devLink, setDevLink] = useState("");
  const [busy, setBusy] = useState(false);

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await api("auth/login", { body: { email, password: pw } });
      window.location.assign("/admin");
    } catch (x) { setErr(errMsg(x)); setBusy(false); }
  };
  const forgot = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(""); setInfo(""); setDevLink("");
    try {
      const r = await api<{ message: string; devResetUrl?: string }>("auth/forgot", { body: { email } });
      setInfo(r.data.message);
      if (r.data.devResetUrl) setDevLink(r.data.devResetUrl);
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  if (mode === "forgot") {
    return (
      <Shell title="Reset password" subtitle="We e-mail you a link that works for 30 minutes">
        <form className="flex flex-col gap-3.5" onSubmit={forgot}>
          <FormField label="E-mail" error={err}>{(id) => <input id={id} className="a-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />}</FormField>
          {info && <p role="status" className="rounded-lg p-2.5 text-[13px]" style={{ background: "var(--a-ok-bg)", color: "var(--a-ok)" }}>{info}</p>}
          {devLink && <p className="a-muted break-all text-[12px]">Dev only: <a className="underline" href={devLink}>open reset link</a></p>}
          <button type="submit" className="a-btn a-btn-primary w-full" style={{ minHeight: 40 }} disabled={busy}>{busy ? "Sending..." : "Send reset link"}</button>
          <button type="button" className="a-btn a-btn-ghost w-full" onClick={() => { setMode("login"); setErr(""); setInfo(""); }}>Back to sign in</button>
        </form>
      </Shell>
    );
  }
  return (
    <Shell title="Admin sign in" subtitle="One panel for all three sites">
      <form className="flex flex-col gap-3.5" onSubmit={login}>
        {notice && <p role="alert" className="rounded-lg p-2.5 text-[13px]" style={{ background: "var(--a-warn-bg)", color: "var(--a-warn)" }}>{notice}</p>}
        <FormField label="E-mail">{(id) => <input id={id} className="a-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />}</FormField>
        <FormField label="Password" error={err}>{(id) => <PasswordInput id={id} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />}</FormField>
        <button type="submit" className="a-btn a-btn-primary w-full" style={{ minHeight: 40 }} disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
        <button type="button" className="a-btn a-btn-ghost w-full" onClick={() => { setMode("forgot"); setErr(""); }}>Forgot password?</button>
      </form>
      <p className="a-muted mt-4 text-center text-[12px]">After 5 wrong passwords the account is locked for 15 minutes.</p>
    </Shell>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw !== again) return setErr("The passwords do not match.");
    setBusy(true); setErr("");
    try { await api("auth/reset", { body: { token, password: pw } }); setDone(true); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <Shell title="Set a new password" subtitle="At least 10 characters with letters and numbers">
      {done ? (
        <div className="flex flex-col gap-3">
          <p role="status" className="rounded-lg p-2.5 text-[13px]" style={{ background: "var(--a-ok-bg)", color: "var(--a-ok)" }}>Password updated. You can sign in now.</p>
          <button type="button" className="a-btn a-btn-primary w-full" onClick={() => router.replace("/admin/login")}>Go to sign in</button>
        </div>
      ) : (
        <form className="flex flex-col gap-3.5" onSubmit={submit}>
          {!token && <p role="alert" className="text-[13px]" style={{ color: "var(--a-bad)" }}>This link is missing its token. Open the link from your e-mail again.</p>}
          <FormField label="New password">{(id) => <PasswordInput id={id} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required hint minLen={10} />}</FormField>
          <FormField label="Repeat password" error={err}>{(id) => <PasswordInput id={id} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />}</FormField>
          <button type="submit" className="a-btn a-btn-primary w-full" style={{ minHeight: 40 }} disabled={busy || !token}>{busy ? "Saving..." : "Set password"}</button>
        </form>
      )}
    </Shell>
  );
}
