"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "cookie-consent";

/** Non-blocking consent bar. Choice ("accepted" | "rejected") is remembered in localStorage 'cookie-consent'. */
export function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem(KEY)) setShow(true); } catch { setShow(true); }
  }, []);
  if (!show) return null;
  const choose = (v: "accepted" | "rejected") => {
    try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
    setShow(false);
    document.dispatchEvent(new CustomEvent("cookie-consent", { detail: v }));
  };
  return (
    <div className="ckb" role="region" aria-label="Cookie consent">
      <p>We use essential cookies to run this site and, with your consent, optional cookies to improve it. See our <Link href="/privacy-policy">Privacy Policy</Link>.</p>
      <div>
        <button type="button" className="btn ghost" onClick={() => choose("rejected")}>Reject non-essential</button>
        <button type="button" className="btn" onClick={() => choose("accepted")}>Accept</button>
      </div>
    </div>
  );
}
