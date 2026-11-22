"use client";
/**
 * Partial-form capture: whatever a visitor types is kept even if they never submit.
 *
 *   const draft = useLeadDraft("home-enquiry", "guidance");
 *   <input onChange={(e) => draft.track("mobile", e.target.value)} />
 *   after a successful submit: draft.markSubmitted(leadId)
 *
 * Or zero-config: put `data-lead-form="home-enquiry"` on any <form> and mount <LeadDraftGlobal /> once (it uses
 * `attachLeadDraft` / event delegation, so dynamically added forms such as popups are covered too).
 *
 * Sending: debounced 800 ms after the last change, immediately on blur, and on pagehide / tab hidden through
 * navigator.sendBeacon (fetch keepalive fallback) to POST /api/public/lead-drafts. The server only stores a draft once
 * the visitor typed a valid-looking mobile, an e-mail or a name of 2+ characters. Password / OTP / card / Aadhaar-like
 * fields are never read.
 */
import { useEffect, useMemo, useRef } from "react";
import { getAttribution, getSessionId } from "./utm";

const ENDPOINT = "/api/public/lead-drafts";
const DEBOUNCE_MS = 800;
const SENSITIVE_NAME = /pass|otp|aadhaar|aadhar|card|cvv|cvc|\bpin\b|secret|token/i;
const HONEYPOT = /^(website|url|hp_?\w*|honeypot)$/i;
const SKIP_TYPES = new Set(["password", "hidden", "file", "submit", "button", "reset", "image"]);

export type LeadDraftApi = {
  /** Record the current value of one field (call on change). */
  track: (field: string, value: string) => void;
  /** Send right now (blur / step change). */
  flush: () => void;
  /** The real form was submitted: stop sending partial data for it. */
  markSubmitted: (leadId?: string) => void;
};

/** Never capture credentials / OTP / card-like fields. */
export function isSensitiveField(name: string, type?: string, autocomplete?: string): boolean {
  if (!name || SENSITIVE_NAME.test(name) || HONEYPOT.test(name)) return true;
  if (type && SKIP_TYPES.has(type.toLowerCase())) return true;
  if (autocomplete && /one-time-code|cc-|password/i.test(autocomplete)) return true;
  return false;
}

const looksIdentifiable = (f: Record<string, string>): boolean => {
  for (const [k, v] of Object.entries(f)) {
    const key = k.toLowerCase();
    if (/name/.test(key) && v.trim().length >= 2) return true;
    if (/mobile|phone|contact|whatsapp|tel/.test(key) && v.replace(/\D/g, "").length >= 10) return true;
    if (/mail/.test(key) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return true;
  }
  return false;
};

function post(body: unknown, beacon: boolean): void {
  const json = JSON.stringify(body);
  try {
    if (beacon && typeof navigator !== "undefined" && navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([json], { type: "application/json" }))) return;
  } catch { /* fall through to fetch */ }
  try { void fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: json, keepalive: true, credentials: "same-origin" }).catch(() => undefined); } catch { /* offline: next change retries */ }
}

type Tracker = LeadDraftApi & { dispose: () => void };
const registry = new Set<Tracker>();

/** Plain (non-React) tracker for one form. */
export function createLeadDraft(formKey: string, _siteKey?: string): Tracker {
  void _siteKey; // the server resolves the site from the host; kept in the signature for callers that know it
  let fields: Record<string, string> = {};
  let lastField = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastSent = "";
  let submitted = false;
  let sid = "";

  const send = (beacon: boolean) => {
    clearTimeout(timer); timer = undefined;
    if (submitted || !looksIdentifiable(fields)) return;
    const payload = { sessionId: getSessionId(), formKey, fields, step: lastField || undefined, pageUrl: window.location.href, utm: getAttribution(), referrer: document.referrer ? document.referrer.slice(0, 300) : undefined };
    const sig = JSON.stringify(fields);
    if (sig === lastSent) return;
    lastSent = sig;
    post(payload, beacon);
  };

  const t: Tracker = {
    track(field, value) {
      if (isSensitiveField(field)) return;
      submitted = false; // typing again after a failed submit resumes capture
      const cur = getSessionId();
      if (sid && cur !== sid) { fields = {}; lastSent = ""; } // a successful submit rotated the session: start a clean draft
      sid = cur;
      lastField = field;
      fields = { ...fields, [field]: value.slice(0, 500) };
      clearTimeout(timer);
      timer = setTimeout(() => send(false), DEBOUNCE_MS);
    },
    flush: () => send(false),
    markSubmitted(leadId) { submitted = true; clearTimeout(timer); timer = undefined; if (leadId) { fields = {}; lastSent = ""; } },
    dispose() { clearTimeout(timer); registry.delete(t); },
  };
  (t as Tracker & { flushBeacon?: () => void }).flushBeacon = () => send(true);
  registry.add(t);
  return t;
}

let pageHooks = false;
function ensurePageHooks(): void {
  if (pageHooks || typeof window === "undefined") return;
  pageHooks = true;
  const flushAll = () => registry.forEach((t) => (t as Tracker & { flushBeacon?: () => void }).flushBeacon?.());
  window.addEventListener("pagehide", flushAll);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushAll(); });
}

/** Hook for forms that want explicit control. */
export function useLeadDraft(formKey: string, siteKey?: string): LeadDraftApi {
  const ref = useRef<Tracker | null>(null);
  const api = useMemo<LeadDraftApi>(() => ({
    track: (f, v) => { ensurePageHooks(); (ref.current ??= createLeadDraft(formKey, siteKey)).track(f, v); },
    flush: () => ref.current?.flush(),
    markSubmitted: (id) => ref.current?.markSubmitted(id),
  }), [formKey, siteKey]);
  useEffect(() => () => { ref.current?.dispose(); ref.current = null; }, [formKey]);
  return api;
}

// ---- zero-config: any <form data-lead-form="key"> ------------------------------------------------------------------
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const isField = (el: EventTarget | null): el is Field => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

function readField(el: Field): { name: string; value: string } | null {
  const name = el.name || el.id;
  const type = el instanceof HTMLInputElement ? el.type : undefined;
  if (isSensitiveField(name, type, el.autocomplete)) return null;
  if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
    if (el.type === "radio" && !el.checked) return null;
    return { name, value: el.type === "checkbox" ? (el.checked ? "yes" : "") : el.value };
  }
  return { name, value: el.value };
}

/** Form-scoped capture: listens to input / change / blur / submit on one form. Returns a detach function. */
export function attachLeadDraft(form: HTMLFormElement, formKey?: string): () => void {
  ensurePageHooks();
  const key = formKey || form.getAttribute("data-lead-form") || `form-${window.location.pathname.slice(1).replace(/\W+/g, "-").slice(0, 30) || "home"}`;
  const t = createLeadDraft(key);
  const onChange = (e: Event) => { if (isField(e.target)) { const r = readField(e.target); if (r) t.track(r.name, r.value); } };
  const onBlur = (e: Event) => { if (isField(e.target)) t.flush(); };
  const onSubmit = () => t.markSubmitted();
  form.addEventListener("input", onChange);
  form.addEventListener("change", onChange);
  form.addEventListener("focusout", onBlur);
  form.addEventListener("submit", onSubmit);
  // browsers may autofill before any event: pick up what is already there
  for (const el of Array.from(form.elements)) if (isField(el)) { const r = readField(el); if (r && r.value) t.track(r.name, r.value); }
  return () => {
    form.removeEventListener("input", onChange); form.removeEventListener("change", onChange);
    form.removeEventListener("focusout", onBlur); form.removeEventListener("submit", onSubmit); t.dispose();
  };
}

/** Delegated version used by <LeadDraftGlobal />: covers every present and future <form data-lead-form>. Returns a detach function. */
export function attachLeadDraftGlobal(): () => void {
  if (typeof document === "undefined") return () => undefined;
  ensurePageHooks();
  const trackers = new WeakMap<HTMLFormElement, Tracker>();
  const formOf = (target: EventTarget | null): HTMLFormElement | null => (isField(target) ? (target.closest("form[data-lead-form]") as HTMLFormElement | null) : null);
  const trackerFor = (form: HTMLFormElement): Tracker => {
    let t = trackers.get(form);
    if (!t) { t = createLeadDraft(form.getAttribute("data-lead-form") || `form-${window.location.pathname.slice(1).replace(/\W+/g, "-").slice(0, 30) || "home"}`); trackers.set(form, t); }
    return t;
  };
  const onChange = (e: Event) => {
    const form = formOf(e.target); if (!form || !isField(e.target)) return;
    const r = readField(e.target); if (r) trackerFor(form).track(r.name, r.value);
  };
  const onBlur = (e: Event) => { const form = formOf(e.target); if (form) trackerFor(form).flush(); };
  const onSubmit = (e: Event) => { const f = e.target; if (f instanceof HTMLFormElement && f.hasAttribute("data-lead-form")) trackerFor(f).markSubmitted(); };
  document.addEventListener("input", onChange, true);
  document.addEventListener("change", onChange, true);
  document.addEventListener("focusout", onBlur, true);
  document.addEventListener("submit", onSubmit, true);
  return () => {
    document.removeEventListener("input", onChange, true); document.removeEventListener("change", onChange, true);
    document.removeEventListener("focusout", onBlur, true); document.removeEventListener("submit", onSubmit, true);
  };
}
