"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiClientError, apiFetch } from "./api";
import type { DocEntry, PortalState, User } from "./types";

/**
 * Server-backed portal store. Identity, application, documents and payments live in the database and are fetched
 * from /api/student/me (httpOnly cookie session). Only non-sensitive UI flags (instructions agreed, one-time flash message)
 * use localStorage. The synchronous-looking API (`me()`, ...) is kept so the screens read like before.
 */
const read = <T,>(k: string): T | null => {
  try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; }
};
const write = (k: string, v: unknown) => {
  try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ }
};

const toUser = (s: PortalState): User => ({ ...s.user, app: s.app, feePaise: s.fee.paise, payments: s.payments, notices: s.notices });

/** Mobile waiting for its sign-up OTP (kept in memory only, never in the URL). */
export type PendingVerification = { mobile: string; devOtp?: string; resendInSec?: number };

export type PortalStore = {
  status: "loading" | "ready";
  me: () => User | null;
  /** Reload everything from the server. Resolves to null when signed out. */
  refresh: () => Promise<User | null>;
  /** Use the portal state returned by login / verify-otp. */
  setSession: (s: PortalState) => void;
  /** Save one application step (server validated). Throws ApiClientError with a readable message. */
  saveStep: (step: number, data: Record<string, unknown>) => Promise<void>;
  /** Final validation + submit (preview -> payment). */
  submit: () => Promise<void>;
  uploadDoc: (type: string, file: File) => Promise<DocEntry>;
  removeDoc: (type: string) => Promise<void>;
  signOut: () => Promise<void>;
  pending: PendingVerification | null;
  setPending: (p: PendingVerification | null) => void;
  agreed: () => boolean;
  setAgreed: () => void;
  takeFlash: () => string | null;
  setFlash: (t: string) => void;
};

export function usePortalStore(siteKey: string): PortalStore {
  const [state, setState] = useState<{ status: "loading" | "ready"; user: User | null }>({ status: "loading", user: null });
  const [pending, setPending] = useState<PendingVerification | null>(null);
  const K = useMemo(() => ({ agreed: `${siteKey}_agreed`, flash: `${siteKey}_flash` }), [siteKey]);
  const userRef = useRef<User | null>(null);
  userRef.current = state.user;

  const set = useCallback((u: User | null) => setState({ status: "ready", user: u }), []);

  /** Run an API call; a 401 means the session ended, so go back to signed-out state. */
  const guarded = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    try { return await fn(); } catch (e) {
      if (e instanceof ApiClientError && e.status === 401) { write(K.flash, "Your session has ended. Please sign in again."); set(null); }
      throw e;
    }
  }, [K, set]);

  const refresh = useCallback(async (): Promise<User | null> => {
    try {
      const u = toUser(await apiFetch<PortalState>("/api/student/me"));
      set(u); return u;
    } catch (e) {
      if (e instanceof ApiClientError && e.status === 401) { set(null); return null; }
      set(userRef.current); throw e;
    }
  }, [set]);

  useEffect(() => { refresh().catch(() => set(null)); }, [refresh, set]);

  return useMemo<PortalStore>(() => ({
    status: state.status,
    me: () => state.user,
    refresh,
    setSession: (s) => set(toUser(s)),
    saveStep: async (step, data) => {
      const app = await guarded(() => apiFetch<User["app"]>("/api/student/application", { method: "PUT", body: { step, data } }));
      const u = userRef.current; if (u) set({ ...u, app });
    },
    submit: async () => {
      const app = await guarded(() => apiFetch<User["app"]>("/api/student/application/submit", { method: "POST" }));
      const u = userRef.current; if (u) set({ ...u, app });
    },
    uploadDoc: async (type, file) => {
      const form = new FormData(); form.set("type", type); form.set("file", file);
      const doc = await guarded(() => apiFetch<DocEntry>("/api/student/documents", { method: "POST", form }));
      await refresh();
      return doc;
    },
    removeDoc: async (type) => { await guarded(() => apiFetch(`/api/student/documents?type=${encodeURIComponent(type)}`, { method: "DELETE" })); await refresh(); },
    signOut: async () => { try { await apiFetch("/api/student/logout", { method: "POST" }); } catch { /* ignore */ } set(null); },
    pending,
    setPending,
    agreed: () => !!read(K.agreed),
    setAgreed() { write(K.agreed, 1); },
    takeFlash(): string | null { const f = read<string>(K.flash); if (f) write(K.flash, null); return f; },
    setFlash(t: string) { write(K.flash, t); },
  }), [state, pending, refresh, set, guarded, K]);
}

