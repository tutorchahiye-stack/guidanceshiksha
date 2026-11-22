"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { Guard, useAdmin } from "../AdminProvider";
import { api, errMsg, useApi } from "../api";
import { Badge, PageHeader, useToast } from "../ui";
import { Help, useWorkSite } from "./useWorkSite";

type Data = { site: { key: string; name: string }; youtubePlaylistIds: string[]; providers: { key: string; label: string; on: boolean; detail: string; help: string }[] };
type Video = { id: string; title: string; url: string; thumbnail: string; publishedAt?: string };
type Test = { ok: boolean; title?: string | null; message?: string; videos: Video[] };

export function IntegrationsManager() {
  return <Guard feature="settings"><Inner /></Guard>;
}

function Inner() {
  const { can } = useAdmin();
  const toast = useToast();
  const ws = useWorkSite();
  const res = useApi<Data>("integrations", { site: ws.key });
  const [ids, setIds] = useState<string[]>([""]);
  const [orig, setOrig] = useState("");
  const [busy, setBusy] = useState(false);
  const [tests, setTests] = useState<Record<number, Test | "loading">>({});
  const canEdit = can("settings", "edit");

  useEffect(() => {
    if (!res.data) return;
    const l = res.data.youtubePlaylistIds.length ? res.data.youtubePlaylistIds : [""];
    setIds(l); setOrig(JSON.stringify(l)); setTests({});
  }, [res.data]);
  const dirty = JSON.stringify(ids) !== orig;

  const test = async (i: number) => {
    setTests((t) => ({ ...t, [i]: "loading" }));
    try { const r = await api<Test>("integrations/youtube-test", { body: { playlist: ids[i] } }); setTests((t) => ({ ...t, [i]: r.data })); }
    catch (e) { setTests((t) => ({ ...t, [i]: { ok: false, message: errMsg(e), videos: [] } })); }
  };
  const save = async () => {
    setBusy(true);
    try { await api("integrations", { method: "PATCH", body: { youtubePlaylistIds: ids.map((x) => x.trim()).filter(Boolean) }, query: { site: ws.key } }); toast("Saved. New videos appear on the website automatically."); res.reload(); }
    catch (e) { toast(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Integrations" subtitle="YouTube videos and the status of connected services." actions={ws.picker} />
      {res.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{res.error}</p>}
      <div className="flex flex-col gap-4">
        <section className="a-card p-4">
          <h2 className="a-h2">YouTube playlists for {res.data?.site.name ?? ws.key}</h2>
          <p className="a-muted mb-3 mt-0.5 text-[12.5px]">The website shows the latest videos of these playlists and updates itself. No manual work after this.</p>
          <Help title="Where do I find the playlist ID?">
            Open YouTube, go to your channel &gt; Playlists and open the playlist. Look at the address bar: the part after <b>list=</b> (it starts with PL) is the playlist ID. You can paste the whole link too. The playlist must be <b>Public</b> or <b>Unlisted</b>. Press <b>Test</b> to see the latest 5 videos.
          </Help>
          <div className="mt-3 flex flex-col gap-3">
            {ids.map((v, i) => {
              const t = tests[i];
              return (
                <div key={i} className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <input className="a-input" style={{ flex: "1 1 240px", width: "auto" }} disabled={!canEdit} placeholder="PLxxxxxxxxxxxxxxxx or playlist link" aria-label={`Playlist ${i + 1}`} value={v} onChange={(e) => setIds((l) => l.map((x, j) => (j === i ? e.target.value : x)))} />
                    <button type="button" className="a-btn" disabled={!v.trim() || t === "loading"} onClick={() => void test(i)}>{t === "loading" ? "Testing..." : "Test"}</button>
                    {ids.length > 1 && <button type="button" className="a-btn a-btn-ghost a-btn-danger" disabled={!canEdit} onClick={() => setIds((l) => l.filter((_, j) => j !== i))}>Remove</button>}
                  </div>
                  {t && t !== "loading" && (t.ok ? (
                    <div className="rounded-lg p-3" style={{ background: "var(--a-ok-bg)" }}>
                      <p className="mb-2 font-semibold" style={{ color: "var(--a-ok)" }}>Works. {t.title ? `Playlist: ${t.title}` : ""}</p>
                      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {t.videos.map((x) => (
                          <li key={x.id} className="flex items-center gap-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={x.thumbnail} alt="" width={80} height={45} className="rounded" style={{ objectFit: "cover" }} />
                            <a href={x.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 text-[12.5px] underline">{x.title}</a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : <p role="alert" className="rounded-lg p-3 text-[13px]" style={{ background: "var(--a-bad-bg)", color: "var(--a-bad)" }}>{t.message}</p>)}
                </div>
              );
            })}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="a-btn" disabled={!canEdit || ids.length >= 5} onClick={() => setIds((l) => [...l, ""])}>Add another playlist</button>
              <button type="button" className="a-btn a-btn-primary" disabled={!canEdit || !dirty || busy} onClick={() => void save()}>{busy ? "Saving..." : "Save playlists"}</button>
            </div>
          </div>
        </section>

        <section className="a-card p-4">
          <h2 className="a-h2">Connected services</h2>
          <p className="a-muted mb-3 mt-0.5 text-[12.5px]">These are set once by whoever manages the hosting. Secrets are never shown here.</p>
          <ul className="flex flex-col gap-2">
            {(res.data?.providers ?? []).map((p) => (
              <li key={p.key} className="flex flex-wrap items-center gap-2 rounded-lg p-3" style={{ border: "1px solid var(--a-border)" }}>
                <div className="min-w-0 flex-1"><p className="font-semibold">{p.label}</p><p className="a-muted text-[12.5px]">{p.detail}{!p.on && ` · ${p.help}`}</p></div>
                <Badge tone={p.on ? "ok" : "warn"}>{p.on ? "Connected" : "Not connected"}</Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
