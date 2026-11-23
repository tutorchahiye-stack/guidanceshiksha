"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { api, errMsg } from "../api";
import { Alert, Button, Skeleton } from "../ui";

export const TITLE_MAX = 60;
export const DESC_MIN = 120;
export const DESC_MAX = 160;
const col = (s: string) => (s === "pass" ? "var(--a-ok)" : s === "warn" ? "var(--a-warn)" : "var(--a-bad)");

/** Thin bar + "n / max" text that turns amber when out of the recommended range. */
export function Counter({ n, min = 0, max }: { n: number; min?: number; max: number }) {
  const bad = n > max || (n > 0 && n < min);
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <div className="h-1.5 flex-1 overflow-hidden rounded" style={{ background: "var(--a-surface2)" }}><div className="h-full" style={{ width: `${Math.min(100, (n / max) * 100)}%`, background: n === 0 ? "transparent" : bad ? "var(--a-warn)" : "var(--a-ok)" }} /></div>
      <span className="a-muted text-[11.5px]">{n} / {max}</span>
    </div>
  );
}

/** Google-style search result preview (desktop and mobile widths). */
export function SerpPreview({ title, description, domain, path }: { title: string; description: string; domain: string; path: string }) {
  const [mobile, setMobile] = useState(false);
  const crumbs = path.split("/").filter(Boolean);
  const t = title.length > 62 ? title.slice(0, 60).trimEnd() + "..." : title;
  const d = description.length > 165 ? description.slice(0, 160).trimEnd() + "..." : description;
  return (
    <div className="a-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="a-label">Google preview</p>
        <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setMobile((m) => !m)} aria-pressed={mobile}>{mobile ? "Mobile" : "Desktop"}</button>
      </div>
      <div style={{ maxWidth: mobile ? 340 : 600 }}>
        <p className="truncate text-[12.5px]" style={{ color: "var(--a-muted)" }}>{domain}{crumbs.length ? " > " + crumbs.join(" > ") : ""}</p>
        <p className="text-[18px] leading-snug" style={{ color: "#1a0dab" }}>{t || "Page title"}</p>
        <p className="text-[13px]" style={{ color: "var(--a-muted)" }}>{d || "Your description appears here. Write a clear 120-160 character summary."}</p>
      </div>
    </div>
  );
}

export type Inspect = {
  url: string; status: number; ms: number; title: string; description: string; canonical: string; robots: string; ogImage: string; h1: string[]; images: number; imagesNoAlt: number; internalLinks: number; words: number;
  ld: { ok: boolean; types: string[]; json: unknown }[]; checks: { key: string; label: string; state: "pass" | "warn" | "fail"; tip: string }[]; score: number;
};

/** Loads the live public page through the inspect API: score, checklist (title/description length, H1, alt text, links) and the JSON-LD it really outputs. */
export function InspectPanel({ site, path, auto }: { site: string; path: string; auto?: boolean }) {
  const [d, setD] = useState<Inspect | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async () => {
    setBusy(true); setErr("");
    try { setD((await api<Inspect>("seo/inspect", { query: { site, path } })).data); } catch (e) { setErr(errMsg(e)); setD(null); } finally { setBusy(false); }
  };
  const [started, setStarted] = useState(false);
  if (auto && !started) { setStarted(true); void run(); }
  return (
    <div className="a-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="a-label">Live page check</p>
        <Button size="sm" loading={busy} onClick={() => void run()}>{d ? "Check again" : "Check the live page"}</Button>
      </div>
      {!d && !busy && !err && <p className="a-muted mt-2 text-[13px]">Loads the page as visitors and search engines see it and scores it. Save first, then check to see your change live.</p>}
      {busy && <Skeleton rows={4} />}
      {err && <div className="mt-2"><Alert tone="bad">{err}</Alert></div>}
      {d && !busy && (
        <div className="mt-2 flex flex-col gap-3 text-[13px]">
          <p className="font-semibold">Score <span style={{ color: d.score >= 80 ? "var(--a-ok)" : d.score >= 50 ? "var(--a-warn)" : "var(--a-bad)" }}>{d.score}/100</span> <span className="a-muted font-normal">- {d.words} words, loaded in {d.ms} ms</span></p>
          <ul className="flex flex-col gap-1.5">
            {d.checks.map((c) => <li key={c.key} className="flex gap-2"><span aria-hidden="true" style={{ color: col(c.state), fontWeight: 700 }}>{c.state === "pass" ? "✓" : c.state === "warn" ? "!" : "✗"}</span><span><b>{c.label}</b>{c.state !== "pass" && <span className="a-muted"> - {c.tip}</span>}</span></li>)}
          </ul>
          <dl className="grid gap-1 text-[12.5px]">
            <div><dt className="a-muted inline">Title: </dt><dd className="inline">{d.title}</dd></div>
            <div><dt className="a-muted inline">Description: </dt><dd className="inline">{d.description}</dd></div>
            <div><dt className="a-muted inline">H1: </dt><dd className="inline">{d.h1.join(" | ") || "none"}</dd></div>
            <div><dt className="a-muted inline">Canonical: </dt><dd className="inline break-all">{d.canonical || "none"}</dd></div>
            <div><dt className="a-muted inline">Robots: </dt><dd className="inline">{d.robots}</dd></div>
          </dl>
          <div>
            <p className="a-label mb-1">Structured data (JSON-LD)</p>
            {d.ld.length === 0 && <p className="a-muted">None on this page.</p>}
            {d.ld.map((x, i) => (
              <details key={i} className="mb-1 rounded border p-2" style={{ borderColor: "var(--a-border)" }}>
                <summary className="cursor-pointer"><span style={{ color: x.ok ? "var(--a-ok)" : "var(--a-bad)" }}>{x.ok ? "Valid" : "Broken"}</span> - {x.types.join(", ")}</summary>
                <pre className="mt-2 max-h-64 overflow-auto text-[11.5px]">{JSON.stringify(x.json, null, 2)}</pre>
              </details>
            ))}
            <a className="underline" target="_blank" rel="noopener noreferrer" href={`https://search.google.com/test/rich-results?url=${encodeURIComponent(d.url)}`}>Test in Google Rich Results (production URL only)</a>
          </div>
        </div>
      )}
    </div>
  );
}
