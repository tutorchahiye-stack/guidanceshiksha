"use client";

import { useId, useState, type FormEvent } from "react";
import { captureUtm } from "@/lib/lead-client";
import { track } from "@/lib/track";
import { ui } from "./ui";

type Props = { slug: string; title: string; ready: boolean; href?: string; size?: string; leadGated: boolean; viaRequest: boolean };

const input = "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-60";

/** Download button for the /downloads cards: direct link, one-click signed link, or lead-gated form (name + mobile) -> file URL. */
export default function DownloadAction({ slug, title, ready, href, size, leadGated, viaRequest }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [url, setUrl] = useState("");

  if (!ready) {
    return <span aria-disabled="true" className="mt-3 inline-flex min-h-11 w-fit cursor-not-allowed items-center rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-400">Not available yet</span>;
  }
  const label = `Download${size ? ` (${size})` : ""}`;
  if (!viaRequest && href) {
    return <a href={href} download className={`${ui.btnAlt} mt-3 w-fit`}>{label}<span className="sr-only"> {title}</span></a>;
  }

  async function request(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setFields({});
    try {
      const res = await fetch("/api/public/downloads/request", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ slug, ...body, pageUrl: window.location.href, utm: captureUtm(), source: `Download: ${title}` }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: { url: string | null }; error?: { message?: string; details?: { path: string; message: string }[] } } | null;
      if (res.ok && json?.ok && json.data?.url) {
        if (leadGated) track("lead_submit", { source: `Download: ${title}` });
        track("download", { slug, title, gated: leadGated });
        setUrl(json.data.url);
        window.open(json.data.url, "_blank", "noopener");
        return;
      }
      const f: Record<string, string> = {};
      for (const d of json?.error?.details ?? []) if (d.path && !f[d.path]) f[d.path] = d.message;
      setFields(f);
      setError(res.status === 429 ? "Too many attempts. Please try again in a few minutes." : (Object.values(f)[0] ?? json?.error?.message ?? "Could not start the download. Please try again."));
    } catch {
      setError("Network problem. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    void request({ name: String(f.get("name") ?? ""), mobile: String(f.get("mobile") ?? ""), email: String(f.get("email") ?? ""), consent: !!f.get("consent"), website: String(f.get("website") ?? "") });
  }

  if (url) {
    return (
      <p role="status" className="mt-3 text-sm text-green-800">
        Your download has started. If it did not, <a className="font-semibold underline" href={url} target="_blank" rel="noopener noreferrer">open the file<span className="sr-only"> {title}</span></a>.
      </p>
    );
  }

  if (!leadGated) {
    return (
      <div className="mt-3">
        <button type="button" disabled={busy} onClick={() => void request({})} className={`${ui.btnAlt} w-fit disabled:cursor-wait disabled:opacity-70`}>{busy ? "Preparing..." : label}<span className="sr-only"> {title}</span></button>
        {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
      </div>
    );
  }

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className={`${ui.btnAlt} mt-3 w-fit`} aria-expanded="false">{label}<span className="sr-only"> {title}</span></button>;
  }
  const err = (n: string) => fields[n] && <span role="alert" className="mt-1 block text-xs font-medium text-red-700">{fields[n]}</span>;
  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3" aria-busy={busy} aria-label={`Get ${title}`}>
      <p className="text-xs text-slate-600">Share your details to get this file. Our counsellor may contact you.</p>
      <label className="block text-xs font-medium text-slate-700" htmlFor={`${id}-n`}>Name<input id={`${id}-n`} name="name" required autoComplete="name" disabled={busy} className={input} />{err("name")}</label>
      <label className="block text-xs font-medium text-slate-700" htmlFor={`${id}-m`}>Mobile number<input id={`${id}-m`} name="mobile" type="tel" inputMode="tel" required autoComplete="tel" disabled={busy} className={input} placeholder="10-digit mobile" />{err("mobile")}</label>
      <label className="block text-xs font-medium text-slate-700" htmlFor={`${id}-e`}>Email (optional)<input id={`${id}-e`} name="email" type="email" autoComplete="email" disabled={busy} className={input} />{err("email")}</label>
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}><label htmlFor={`${id}-w`}>Website</label><input id={`${id}-w`} name="website" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex items-start gap-2 text-xs text-slate-600"><input type="checkbox" name="consent" required disabled={busy} className="mt-0.5" /><span>I agree to be contacted and accept the <a className="underline" href="/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>.</span></label>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={`${ui.btn} disabled:cursor-wait disabled:opacity-70`}>{busy ? "Please wait..." : "Get the file"}</button>
        <button type="button" onClick={() => setOpen(false)} disabled={busy} className={ui.btnAlt}>Cancel</button>
      </div>
    </form>
  );
}
