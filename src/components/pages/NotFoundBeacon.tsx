"use client";
import { useEffect } from "react";
import { useParams } from "next/navigation";

/** Tells the server which URL was missing (Admin > SEO > Missing pages). Fire-and-forget; real browsers only. */
export default function NotFoundBeacon() {
  const params = useParams<{ site?: string }>();
  useEffect(() => {
    try {
      const site = typeof params?.site === "string" ? params.site : "";
      if (!site) return;
      void fetch("/api/public/log-404", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site, path: location.pathname }) });
    } catch { /* ignore */ }
  }, [params]);
  return null;
}
