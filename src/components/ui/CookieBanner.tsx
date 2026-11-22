"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

const KEY = "cookie-consent";
const MINIMISE_MS = 15000;

type View = "full" | "mini" | null;

/**
 * Compact, non-blocking consent bar. The choice ("accepted" | "rejected") is remembered in localStorage 'cookie-consent' and the bar
 * disappears for good. Without a choice it minimises itself to a small "Cookies" chip after 15s (the chip re-opens it).
 */
export function CookieBanner() {
  const [view, setView] = useState<View>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let chosen = false;
    try { chosen = !!localStorage.getItem(KEY); } catch { /* storage blocked: still show once per page view */ }
    if (chosen) return;
    setView("full");
    const t = setTimeout(() => {
      if (!box.current?.contains(document.activeElement)) setView("mini");
    }, MINIMISE_MS);
    return () => clearTimeout(t);
  }, []);

  if (!view) return null;
  const choose = (v: "accepted" | "rejected") => {
    try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
    setView(null);
    document.dispatchEvent(new CustomEvent("cookie-consent", { detail: v }));
  };

  if (view === "mini") {
    return (
      <button type="button" className="ck-mini" aria-label="Cookie settings" onClick={() => setView("full")}>
        <Icon n="shield" /><span>Cookies</span>
      </button>
    );
  }
  return (
    <div ref={box} className="ck" role="region" aria-label="Cookie consent">
      <p>We use essential cookies, and optional ones only with your consent. <Link href="/privacy-policy">Privacy Policy</Link></p>
      <div className="ck-a">
        <button type="button" className="ck-b" onClick={() => choose("rejected")}>Reject</button>
        <button type="button" className="ck-b pri" onClick={() => choose("accepted")}>Accept</button>
      </div>
      <button type="button" className="ck-x" aria-label="Minimise cookie notice" onClick={() => setView("mini")}><Icon n="x" /></button>
    </div>
  );
}
