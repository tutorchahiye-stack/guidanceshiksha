"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { api, errMsg, useApi } from "../api";
import { Alert, Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, Skeleton, useToast, type Column } from "../ui";
import { InspectPanel } from "./shared";

type Missing = { path: string; hits: number; hasRedirect: boolean };

export function MissingTab({ site, canEdit, onRedirect }: { site: string; canEdit: boolean; onRedirect: (path: string) => void }) {
  const toast = useToast();
  const L = useApi<{ rows: Missing[] }>("seo/not-found", { site });
  const [clear, setClear] = useState(false);
  const drop = async (path?: string) => {
    try { await api("seo/not-found", { method: "DELETE", query: { site, path } }); toast(path ? "Removed" : "Log cleared"); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const cols: Column<Missing>[] = [
    { key: "path", header: "Address that was not found", primary: true, render: (r) => <code className="break-all text-[12.5px]">{r.path}</code> },
    { key: "hits", header: "Visits", align: "right", sort: (r) => r.hits, render: (r) => r.hits },
    { key: "r", header: "Redirect", render: (r) => (r.hasRedirect ? <Badge tone="ok">Has redirect</Badge> : <span className="a-muted">none</span>) },
  ];
  return (
    <>
      <p className="a-muted mb-3 text-[13px]">Real visitors who landed on a page that does not exist. Fix the biggest ones by adding a redirect to the right page. Crawler traffic and file requests are not counted.</p>
      <div className="mb-3 flex gap-2">{canEdit && (L.data?.rows.length ?? 0) > 0 && <button type="button" className="a-btn" onClick={() => setClear(true)}>Clear the list</button>}</div>
      {L.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      {L.loading && !L.data ? <Skeleton rows={5} /> : (
        <DataTable caption="Missing pages" rows={L.data?.rows ?? []} columns={cols} getId={(r) => r.path} pageSize={25} initialSort={{ key: "hits", dir: "desc" }}
          rowActions={canEdit ? (r) => [{ label: "Create redirect", onClick: () => onRedirect(r.path), hidden: r.hasRedirect }, { label: "Dismiss", onClick: () => void drop(r.path) }] : undefined}
          empty={<EmptyState title="No missing pages recorded" hint="Good news, or no visitor has hit a broken link yet." />} />
      )}
      <ConfirmDialog open={clear} danger title="Clear the missing-pages list?" message="Counts start again from zero." confirmLabel="Clear" onCancel={() => setClear(false)} onConfirm={() => { setClear(false); void drop(); }} />
    </>
  );
}

type SitemapData = { origin: string; total: number; groups: Record<string, number>; sample: { url: string; priority: number; freq: string; lastmod: string | null }[]; robots: string; indexingOn: boolean; sitemapUrl: string; ping: { name: string; url: string; note: string }[] };

export function SitemapTab({ site }: { site: string }) {
  const L = useApi<SitemapData>("seo/sitemap", { site });
  if (L.loading && !L.data) return <Skeleton rows={6} />;
  if (L.error || !L.data) return <p role="alert" style={{ color: "var(--a-bad)" }}>{L.error || "Could not load"}</p>;
  const d = L.data;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        <Card title="Sitemap" description="Every page Google is asked to index. Built from the live data, so new posts and colleges appear on their own.">
          <p className="text-[14px]"><b>{d.total}</b> pages - <a className="underline" href={d.sitemapUrl} target="_blank" rel="noopener noreferrer">{d.sitemapUrl}</a></p>
          <div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(d.groups).map(([k, n]) => <Badge key={k} tone="neutral">{k}: {n}</Badge>)}</div>
          {!d.indexingOn && <div className="mt-3"><Alert tone="warn">Indexing is switched off on this server, so the live /sitemap.xml and robots.txt block everything. This preview shows what they will contain at launch.</Alert></div>}
          <details className="mt-3"><summary className="cursor-pointer text-[13.5px] font-semibold">First {d.sample.length} URLs</summary>
            <div className="mt-2 max-h-80 overflow-auto text-[12px]">
              {d.sample.map((s) => <p key={s.url} className="break-all py-0.5"><span className="a-muted">{s.lastmod ?? "--"} / {s.priority.toFixed(1)}</span> {s.url}</p>)}
            </div>
          </details>
        </Card>
        <Card title="Tell search engines" description="Sitemaps are re-read automatically. Submit once so they know where yours is.">
          <ul className="flex flex-col gap-2 text-[13.5px]">
            {d.ping.map((p) => <li key={p.name}><a className="font-semibold underline" href={p.url} target="_blank" rel="noopener noreferrer">{p.name}</a><span className="a-muted block text-[12.5px]">{p.note}</span></li>)}
          </ul>
        </Card>
      </div>
      <Card title="robots.txt preview" description="Rules for crawlers. Add your own lines in the Defaults tab.">
        <pre className="max-h-[28rem] overflow-auto rounded p-3 text-[12px]" style={{ background: "var(--a-surface2)" }}>{d.robots}</pre>
      </Card>
    </div>
  );
}

export function CheckTab({ site, domain }: { site: string; domain: string }) {
  const [path, setPath] = useState("/");
  const [run, setRun] = useState("/");
  const [n, setN] = useState(0);
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <p className="a-muted text-[13px]">Type a page address to see exactly what Google reads: title, description, H1, image alt text, links and structured data, with a score.</p>
      <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); setRun(path.startsWith("/") ? path : "/" + path); setN((x) => x + 1); }}>
        <span className="a-muted text-[13px]">{domain}</span>
        <input className="a-input" style={{ maxWidth: 360 }} aria-label="Page address" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/colleges" />
        <Button variant="primary" type="submit">Check</Button>
      </form>
      {n > 0 && <InspectPanel key={`${run}-${n}`} site={site} path={run} auto />}
    </div>
  );
}
