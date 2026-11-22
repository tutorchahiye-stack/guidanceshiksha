"use client";
/**
 * Browser-side lead submission shared by every public form.
 *  - POSTs to /api/public/leads with first/last-touch attribution (lib/utm.ts, 30 days), session id (links the partial-form draft), page URL and source.
 *  - On a network failure / 5xx the lead is queued in localStorage ("leads", the old key) and retried on the next page load / when the browser is back online.
 *  - Validation (400) and rate-limit (429) errors are returned to the form as inline messages and are NOT queued.
 */
import { track } from "./track";
import { captureAttribution, getAttribution, getSessionId, rotateSessionId } from "./utm";

export type LeadInput = { name: string; mobile: string; email?: string; city?: string; course?: string; message?: string; consent?: boolean; source: string; website?: string; formKey?: string };
export type LeadResult = { ok: true; queued?: boolean } | { ok: false; message: string; fields?: Record<string, string> };

const QUEUE = "leads";
const ENDPOINT = "/api/public/leads";

const read = <T,>(s: Storage | undefined, k: string, d: T): T => { try { return JSON.parse(s?.getItem(k) || "null") ?? d; } catch { return d; } };
const write = (s: Storage | undefined, k: string, v: unknown) => { try { s?.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const ls = () => { try { return window.localStorage; } catch { return undefined; } };

/** Capture first / last touch attribution (UTM, click ids, referrer, landing page; 30 days) and return the flat record sent as `utm`. */
export function captureUtm(): Record<string, string> {
  if (typeof window === "undefined") return {};
  captureAttribution();
  return getAttribution();
}

type Queued = { id: string; site?: string; source: string; name: string; phone: string; email: string; city: string; course: string; createdAt: string; queued: true; payload: Record<string, unknown> };

function queue(payload: Record<string, unknown>) {
  const all = read<unknown[]>(ls(), QUEUE, []);
  const item: Queued = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, source: String(payload.source ?? ""), name: String(payload.name ?? ""), phone: String(payload.mobile ?? ""),
    email: String(payload.email ?? ""), city: String(payload.city ?? ""), course: String(payload.course ?? ""), createdAt: new Date().toISOString(), queued: true, payload,
  };
  all.push(item);
  write(ls(), QUEUE, all);
}

async function post(payload: Record<string, unknown>): Promise<Response> {
  // 8s cap so a slow server can never leave a form stuck on "Sending..." (a timeout falls into the offline queue and is retried).
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    return await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), credentials: "same-origin", keepalive: true, signal: ctl.signal });
  } finally { clearTimeout(timer); }
}

let flushing = false;
/** Re-send queued leads. Entries are removed once the server accepts (or permanently rejects) them. */
export async function flushLeadQueue(): Promise<void> {
  if (flushing || typeof window === "undefined") return;
  const all = read<Partial<Queued>[]>(ls(), QUEUE, []);
  const pending = all.filter((l) => l.queued && l.payload);
  if (!pending.length) return;
  flushing = true;
  try {
    const done = new Set<string>();
    for (const l of pending) {
      try {
        const res = await post(l.payload as Record<string, unknown>);
        if (res.status < 500 && res.status !== 429) done.add(l.id as string); // accepted, or invalid and never going to succeed
      } catch { break; /* still offline */ }
    }
    if (done.size) write(ls(), QUEUE, read<Partial<Queued>[]>(ls(), QUEUE, []).filter((l) => !(l.id && done.has(l.id))));
  } finally { flushing = false; }
}

let started = false;
/** Capture UTM params and arm the offline retry (idempotent). Call from an always-mounted client component. */
export function startLeadQueue(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  captureUtm();
  window.addEventListener("online", () => void flushLeadQueue());
  setTimeout(() => void flushLeadQueue(), 3000);
}

/** Submit one lead. Never throws. */
export async function submitLead(input: LeadInput): Promise<LeadResult> {
  const payload: Record<string, unknown> = { ...input, pageUrl: window.location.href, utm: captureUtm(), sessionId: getSessionId() };
  try {
    const res = await post(payload);
    const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: { message?: string; details?: { path: string; message: string }[] } } | null;
    if (res.ok && json?.ok) {
      track("lead_submit", { source: input.source, course: input.course });
      rotateSessionId(); // the draft of this form is now a lead; the next enquiry starts a new draft
      void flushLeadQueue();
      return { ok: true };
    }
    if (res.status >= 500) throw new Error(`server ${res.status}`);
    const fields: Record<string, string> = {};
    for (const d of json?.error?.details ?? []) if (d.path && !fields[d.path]) fields[d.path] = d.message;
    return { ok: false, fields, message: res.status === 429 ? "Too many attempts. Please try again in a few minutes or call us." : (Object.values(fields)[0] ?? json?.error?.message ?? "Please check your details and try again.") };
  } catch {
    queue(payload); // offline fallback only: retried later by flushLeadQueue
    rotateSessionId();
    track("lead_submit", { source: input.source, course: input.course, queued: true });
    return { ok: true, queued: true };
  }
}
