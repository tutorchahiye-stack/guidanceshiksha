"use client";
import { useEffect } from "react";
import { track } from "@/lib/track";
import { startLeadQueue } from "@/lib/lead-client";

/**
 * Site-wide analytics + lead plumbing (renders nothing): captures UTM params, arms the offline lead retry and fires
 * `register_click` / `whatsapp_click` / `download` from delegated clicks (no per-link wiring needed).
 */
export function TrackClicks() {
  useEffect(() => {
    startLeadQueue();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const label = (a.textContent || "").trim().slice(0, 60);
      if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\b|^whatsapp:/i.test(href)) track("whatsapp_click", { href, label, page: location.pathname });
      else if (/^\/registration(\/|\?|#|$)/.test(href)) track("register_click", { href, label, page: location.pathname });
      else if (a.hasAttribute("download") && href && !a.hasAttribute("data-dl-tracked")) track("download", { href, label, page: location.pathname });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
