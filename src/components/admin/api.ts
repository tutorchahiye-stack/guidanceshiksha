"use client";
/** Tiny client for /api/admin/*: {ok,data,meta?} envelope, typed errors, and a list/query hook. */
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiFail extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); }
}
export type Meta = { page: number; pageSize: number; total: number; totalPages: number; [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
type Query = Record<string, string | number | boolean | null | undefined>;

export function qstr(q?: Query): string {
  if (!q) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; query?: Query; form?: FormData } = {}): Promise<{ data: T; meta?: Meta }> {
  const res = await fetch(`/api/admin/${path}${qstr(opts.query)}`, {
    method: opts.method ?? (opts.body !== undefined || opts.form ? "POST" : "GET"),
    credentials: "same-origin",
    headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
  let json: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  try { json = await res.json(); } catch { /* non-JSON */ }
  if (res.status === 401 && !path.startsWith("auth/login") && typeof window !== "undefined") { window.location.href = "/admin/login"; }
  if (!json || json.ok !== true) {
    const e = json?.error;
    const detail = Array.isArray(e?.details) && e.details.length ? `: ${e.details.map((d: { path: string; message: string }) => `${d.path} ${d.message}`).join("; ")}` : "";
    throw new ApiFail(res.status, e?.code ?? "ERROR", (e?.message ?? `Request failed (${res.status})`) + (e?.message === "Validation failed" ? detail : ""), e?.details);
  }
  return { data: json.data as T, meta: json.meta };
}

export const errMsg = (e: unknown): string => (e instanceof Error ? e.message : "Something went wrong");

/** Download a CSV/HTML endpoint through the browser (keeps cookies, honours the filters in `query`). */
export function openAdminUrl(path: string, query?: Query, download = false): void {
  const url = `/api/admin/${path}${qstr(query)}`;
  if (download) { const a = document.createElement("a"); a.href = url; a.click(); } else window.open(url, "_blank", "noopener");
}

/** GET with automatic reload when path/params change. `rows` is the data array for list endpoints. */
export function useApi<T>(path: string | null, query?: Query) {
  const [data, setData] = useState<T | null>(null);
  const [meta, setMeta] = useState<Meta | undefined>();
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState<string>("");
  const seq = useRef(0);
  const key = path ? path + qstr(query) : "";
  const load = useCallback(async () => {
    if (!path) return;
    const my = ++seq.current;
    setLoading(true);
    try {
      const r = await api<T>(path, { query });
      if (my !== seq.current) return;
      setData(r.data); setMeta(r.meta); setError("");
    } catch (e) {
      if (my !== seq.current) return;
      setError(errMsg(e));
    } finally { if (my === seq.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { void load(); }, [load]);
  return { data, meta, loading, error, reload: load, setData };
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Upload a file via POST /api/admin/upload -> { key, url, ... }. */
export async function uploadFile(file: File, o: { kind?: "image" | "pdf" | "file"; folder?: string; site?: string } = {}) {
  const form = new FormData();
  form.set("file", file);
  form.set("kind", o.kind ?? "file");
  if (o.folder) form.set("folder", o.folder);
  return (await api<{ key: string; url: string; mime: string; sizeBytes: number; sizeLabel: string; fileName: string; fileType: string }>("upload", { form, query: { site: o.site } })).data;
}
