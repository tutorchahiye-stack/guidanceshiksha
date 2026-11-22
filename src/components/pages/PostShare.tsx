"use client";
import { useState } from "react";
import "@/styles/home.css";

/** Share buttons (WhatsApp, Facebook, X, LinkedIn, copy link). The URL is given by the server so the markup is static. */
export default function PostShare({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt("Copy this link", url); }
  };
  const links: [string, string][] = [
    ["WhatsApp", `https://wa.me/?text=${t}%20${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["X", `https://twitter.com/intent/tweet?url=${u}&text=${t}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
  ];
  return (
    <div className="hm-share" role="group" aria-label="Share this article">
      <b>Share</b>
      {links.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener noreferrer">{n}<span className="sr-only"> (opens in a new tab)</span></a>)}
      <button type="button" onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>
    </div>
  );
}
