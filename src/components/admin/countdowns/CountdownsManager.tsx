"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { Guard, useAdmin } from "../AdminProvider";
import { api, errMsg, useApi } from "../api";
import { Badge, Drawer, EmptyState, FormField, Icon, PageHeader, useToast, type Tone } from "../ui";
import { Help, useWorkSite } from "../site/useWorkSite";
import { useConfirm } from "../site/useConfirm";

type Item = {
  id: string; shared: boolean; label: string; subtitle: string | null; targetAt: string; linkUrl: string | null; ctaLabel: string | null; placement: "home_strip" | "banner" | "page";
  pagePath: string | null; priority: number; tone: string | null; active: boolean; startsAt: string | null; endsAt: string | null; status: "live" | "scheduled" | "ended" | "off" | "past";
};
type Data = { items: Item[]; activeStripId: string | null };

const IST = 5.5 * 3600_000;
/** ISO -> "YYYY-MM-DDTHH:mm" showing India time, whatever the browser's timezone is. */
const toIst = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() + IST).toISOString().slice(0, 16) : "");
/** "YYYY-MM-DDTHH:mm" typed as India time -> ISO. */
const fromIst = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : null);
const fmtIst = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) + " IST" : "");

const PLACEMENT: Record<string, string> = { home_strip: "Home page strip", banner: "Banner", page: "Specific page" };
const TONES: { value: string; label: string; bg: string; fg: string }[] = [
  { value: "default", label: "Brand (blue)", bg: "#0f2a5c", fg: "#ffffff" },
  { value: "urgent", label: "Urgent (red)", bg: "#b91c1c", fg: "#ffffff" },
  { value: "success", label: "Positive (green)", bg: "#047857", fg: "#ffffff" },
  { value: "dark", label: "Dark", bg: "#111827", fg: "#ffffff" },
];
const STATUS: Record<Item["status"], { label: string; tone: Tone }> = {
  live: { label: "Live", tone: "ok" }, scheduled: { label: "Scheduled", tone: "info" }, ended: { label: "Ended", tone: "neutral" }, off: { label: "Switched off", tone: "neutral" }, past: { label: "Date passed", tone: "warn" },
};

export function CountdownsManager() {
  return <Guard feature="content"><Inner /></Guard>;
}

function Inner() {
  const { can } = useAdmin();
  const toast = useToast();
  const ws = useWorkSite();
  const { siteName } = useAdmin();
  const res = useApi<Data>("countdowns", { site: ws.key });
  const [edit, setEdit] = useState<Partial<Item> | null>(null);
  const [confirm, dialog] = useConfirm();
  const items = res.data?.items ?? [];
  const canEdit = can("content", "edit");
  const canCreate = can("content", "create");

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast(ok); res.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const move = (i: number, d: -1 | 1) => {
    const ids = items.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void run(() => api("countdowns/reorder", { body: { ids } }), "Order saved");
  };

  return (
    <>
      <PageHeader
        title="Countdowns"
        subtitle="Deadline timers such as 'Last date to register'. The website shows the highest one in the list that is live."
        actions={<>{ws.picker}{canCreate && <button type="button" className="a-btn a-btn-primary" onClick={() => setEdit({ placement: "home_strip", priority: 50, active: true, tone: "default", ctaLabel: "Register now", linkUrl: "/registration" })}><Icon name="plus" size={16} />New countdown</button>}</>}
      />
      <div className="mb-3"><Help title="How to use">Add a countdown, choose where it appears and the deadline. If you have several, put the one you want visitors to see first at the top (use the arrows). A timer switches itself off after its end time.</Help></div>
      {res.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{res.error}</p>}
      {!res.loading && items.length === 0 ? (
        <div className="a-card"><EmptyState title={`No countdowns yet for ${siteName(ws.key)}`} hint="Add the first deadline to show a timer on the home page." action={canCreate ? <button type="button" className="a-btn a-btn-primary" onClick={() => setEdit({ placement: "home_strip", priority: 50, active: true, tone: "default" })}>New countdown</button> : undefined} /></div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((c, i) => (
            <li key={c.id} className="a-card p-3 sm:p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex flex-col gap-1">
                  <button type="button" className="a-btn a-btn-icon a-btn-sm" aria-label="Move up" disabled={!canEdit || i === 0} onClick={() => move(i, -1)}><Icon name="up" size={16} /></button>
                  <button type="button" className="a-btn a-btn-icon a-btn-sm" aria-label="Move down" disabled={!canEdit || i === items.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={16} /></button>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="a-h2 break-words">{c.label}</h3>
                    <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
                    {res.data?.activeStripId === c.id && <Badge tone="accent">Showing on website now</Badge>}
                    {c.shared && <Badge tone="info">All sites</Badge>}
                  </div>
                  <p className="a-muted mt-0.5 text-[12.5px]">{PLACEMENT[c.placement]}{c.pagePath ? ` (${c.pagePath})` : ""} · ends {fmtIst(c.targetAt)}</p>
                  {c.subtitle && <p className="mt-0.5 text-[13px]">{c.subtitle}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-[12.5px] font-medium">
                    <input type="checkbox" role="switch" className="a-switch" checked={c.active} disabled={!canEdit} onChange={(e) => void run(() => api(`countdowns/${c.id}`, { method: "PATCH", body: { active: e.target.checked } }), e.target.checked ? "Switched on" : "Switched off")} />
                    {c.active ? "On" : "Off"}
                  </label>
                  <button type="button" className="a-btn a-btn-sm" disabled={!canEdit} onClick={() => setEdit(c)}><Icon name="edit" size={15} />Edit</button>
                  <button type="button" className="a-btn a-btn-sm" disabled={!canCreate} onClick={() => void run(() => api(`countdowns/${c.id}/duplicate`, { method: "POST", body: {} }), "Copy created (switched off)")}>Duplicate</button>
                  <button type="button" className="a-btn a-btn-sm a-btn-danger" disabled={!can("content", "delete")} onClick={async () => {
                    if (await confirm({ title: "Delete this countdown?", body: <p>&ldquo;{c.label}&rdquo; will disappear from the website. You can create it again later.</p>, confirmLabel: "Delete", danger: true })) void run(() => api(`countdowns/${c.id}`, { method: "DELETE" }), "Deleted");
                  }}>Delete</button>
                </div>
              </div>
              <div className="mt-3"><Strip c={c} /></div>
            </li>
          ))}
        </ul>
      )}
      {edit && <Editor initial={edit} site={ws.key} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); res.reload(); }} />}
      {dialog}
    </>
  );
}

function useNow() {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(t); }, []);
  return n;
}

/** Same look as the website strip (approximate): label, timer boxes and a button. */
function Strip({ c }: { c: Pick<Item, "label" | "subtitle" | "targetAt" | "ctaLabel" | "tone"> }) {
  const now = useNow();
  const tone = TONES.find((t) => t.value === (c.tone ?? "default")) ?? TONES[0];
  const ms = Math.max(0, new Date(c.targetAt).getTime() - now);
  const parts: [number, string][] = [[Math.floor(ms / 86400000), "Days"], [Math.floor(ms / 3600000) % 24, "Hrs"], [Math.floor(ms / 60000) % 60, "Min"], [Math.floor(ms / 1000) % 60, "Sec"]];
  const valid = !Number.isNaN(new Date(c.targetAt).getTime());
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl px-4 py-3" style={{ background: tone.bg, color: tone.fg }} aria-label="Preview of the strip">
      <div className="min-w-0 flex-1" style={{ flexBasis: 180 }}>
        <p className="font-bold leading-tight">{c.label || "Your label"}</p>
        {c.subtitle && <p className="text-[12.5px] opacity-85">{c.subtitle}</p>}
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {parts.map(([n, l]) => (
          <div key={l} className="grid min-w-[46px] place-items-center rounded-lg px-1.5 py-1" style={{ background: "rgb(255 255 255 / .15)" }}>
            <span className="text-[17px] font-bold tabular-nums leading-none">{valid ? String(n).padStart(2, "0") : "--"}</span>
            <span className="text-[9.5px] uppercase opacity-80">{l}</span>
          </div>
        ))}
      </div>
      {c.ctaLabel && <span className="rounded-lg px-3 py-1.5 text-[13px] font-bold" style={{ background: "#fff", color: tone.bg }}>{c.ctaLabel}</span>}
    </div>
  );
}

function Editor({ initial, site, onClose, onSaved }: { initial: Partial<Item>; site: string; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const { sites } = useAdmin();
  const isNew = !initial.id;
  const [f, setF] = useState({
    label: initial.label ?? "", subtitle: initial.subtitle ?? "", target: toIst(initial.targetAt), linkUrl: initial.linkUrl ?? "", ctaLabel: initial.ctaLabel ?? "",
    placement: initial.placement ?? "home_strip", pagePath: initial.pagePath ?? "", priority: initial.priority ?? 50, tone: initial.tone ?? "default", active: initial.active ?? true,
    startsAt: toIst(initial.startsAt), endsAt: toIst(initial.endsAt), shared: initial.shared ?? false,
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  const save = async () => {
    setErr("");
    if (!f.target) { setErr("Choose the deadline date and time."); return; }
    const body: any = {
      label: f.label.trim(), subtitle: f.subtitle.trim(), targetAt: fromIst(f.target), linkUrl: f.linkUrl.trim(), ctaLabel: f.ctaLabel.trim(), placement: f.placement,
      pagePath: f.placement === "page" ? f.pagePath.trim() : "", priority: Number(f.priority) || 0, tone: f.tone, active: f.active, startsAt: f.startsAt ? fromIst(f.startsAt) : null, endsAt: f.endsAt ? fromIst(f.endsAt) : null,
    };
    if (isNew) body.shared = f.shared;
    setBusy(true);
    try {
      if (isNew) await api("countdowns", { method: "POST", body, query: { site } });
      else await api(`countdowns/${initial.id}`, { method: "PATCH", body });
      toast(isNew ? "Countdown added" : "Countdown saved");
      onSaved();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const previewIso = f.target ? fromIst(f.target)! : "";

  return (
    <Drawer open onClose={onClose} title={isNew ? "New countdown" : "Edit countdown"} subtitle="Times are in India time (IST)."
      footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="button" className="a-btn a-btn-primary" disabled={busy} onClick={() => void save()}>{busy ? "Saving..." : "Save"}</button></>}>
      <div className="flex flex-col gap-4">
        <Strip c={{ label: f.label, subtitle: f.subtitle || null, targetAt: previewIso, ctaLabel: f.ctaLabel || null, tone: f.tone }} />
        <FormField label="Label *" hint="Short and clear, for example: Last date to register">{(id) => <input id={id} className="a-input" maxLength={160} value={f.label} onChange={(e) => set({ label: e.target.value })} />}</FormField>
        <FormField label="Sub-title (optional)">{(id) => <input id={id} className="a-input" maxLength={300} value={f.subtitle} onChange={(e) => set({ subtitle: e.target.value })} placeholder="Seats are filling fast" />}</FormField>
        <FormField label="Deadline (India time) *">{(id) => <input id={id} type="datetime-local" className="a-input" value={f.target} onChange={(e) => set({ target: e.target.value })} />}</FormField>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Button text" hint="Leave empty for no button">{(id) => <input id={id} className="a-input" maxLength={40} value={f.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} placeholder="Register now" />}</FormField>
          <FormField label="Button link" hint="A page like /registration or a full https:// link">{(id) => <input id={id} className="a-input" value={f.linkUrl} onChange={(e) => set({ linkUrl: e.target.value })} placeholder="/registration" />}</FormField>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Where to show it">{(id) => (
            <select id={id} className="a-select" value={f.placement} onChange={(e) => set({ placement: e.target.value as any })}>
              {Object.entries(PLACEMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>)}
          </FormField>
          {f.placement === "page" ? <FormField label="Page address" hint="For example /scholarships">{(id) => <input id={id} className="a-input" value={f.pagePath} onChange={(e) => set({ pagePath: e.target.value })} placeholder="/scholarships" />}</FormField> : (
            <FormField label="Colour">{(id) => <select id={id} className="a-select" value={f.tone} onChange={(e) => set({ tone: e.target.value })}>{TONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>}</FormField>
          )}
        </div>
        {f.placement === "page" && <FormField label="Colour">{(id) => <select id={id} className="a-select" value={f.tone} onChange={(e) => set({ tone: e.target.value })}>{TONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>}</FormField>}
        <FormField label="Priority" hint="If several are live, the highest number is shown. You can also reorder with the arrows on the list.">{(id) => <input id={id} type="number" min={0} max={1000} className="a-input" value={f.priority} onChange={(e) => set({ priority: Number(e.target.value) })} />}</FormField>
        <details className="rounded-lg p-3" style={{ border: "1px solid var(--a-border)" }}>
          <summary className="cursor-pointer font-semibold">Show only between these dates (optional)</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <FormField label="Start showing at">{(id) => <input id={id} type="datetime-local" className="a-input" value={f.startsAt} onChange={(e) => set({ startsAt: e.target.value })} />}</FormField>
            <FormField label="Stop showing at">{(id) => <input id={id} type="datetime-local" className="a-input" value={f.endsAt} onChange={(e) => set({ endsAt: e.target.value })} />}</FormField>
          </div>
        </details>
        <label className="flex items-center gap-3"><input type="checkbox" role="switch" className="a-switch" checked={f.active} onChange={(e) => set({ active: e.target.checked })} /><span className="font-medium">Switched on</span></label>
        {isNew && sites.length > 1 && (
          <label className="flex items-start gap-3"><input type="checkbox" className="a-check mt-1" checked={f.shared} onChange={(e) => set({ shared: e.target.checked })} /><span><span className="block font-medium">Show on all websites</span><span className="a-muted text-[12px]">Otherwise it is only for {site}. Needs access to every site.</span></span></label>
        )}
        {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
      </div>
    </Drawer>
  );
}
