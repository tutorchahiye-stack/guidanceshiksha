/** Tiny fetch wrapper for the {ok,data}|{ok:false,error} API envelope. Cookies are httpOnly + same-origin, nothing is stored in JS. */

export class ApiClientError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string, public readonly details?: unknown) {
    super(message);
    this.name = "ApiClientError";
  }
}

type Opts = { method?: string; body?: unknown; form?: FormData };
type Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string; details?: unknown } };

/** Friendly message from a validation error (first issue) or the error message itself. */
function messageOf(e: { message: string; details?: unknown }): string {
  if (Array.isArray(e.details) && e.details.length) {
    const first = e.details[0] as { message?: string };
    if (first?.message) return first.message;
  }
  return e.message;
}

export async function apiFetch<T>(path: string, opts: Opts = {}): Promise<T> {
  const init: RequestInit = { method: opts.method ?? "GET", credentials: "same-origin", headers: { Accept: "application/json" } };
  if (opts.form) init.body = opts.form;
  else if (opts.body !== undefined) { init.body = JSON.stringify(opts.body); (init.headers as Record<string, string>)["Content-Type"] = "application/json"; }
  let res: Response;
  try { res = await fetch(path, init); } catch { throw new ApiClientError(0, "NETWORK", "Network error. Please check your connection and try again."); }
  let json: Envelope<T> | null = null;
  try { json = (await res.json()) as Envelope<T>; } catch { /* non-JSON */ }
  if (!json) throw new ApiClientError(res.status, "BAD_RESPONSE", "Unexpected response from the server.");
  if (!json.ok) throw new ApiClientError(res.status, json.error.code, messageOf(json.error), json.error.details);
  return json.data;
}
