/** Pure (edge-safe) redirect rules shared by the middleware, the admin API and the admin screen. No imports. */
export type RedirectRule = { from: string; to: string; code: 301 | 302 | 307 | 308; note?: string; enabled?: boolean };

/** Path key used for matching/storing: no query/hash, lower-case, leading slash, no trailing slash (except "/"). Trailing "*" is kept (wildcard). */
export function normPath(p: string): string {
  let s = (p || "").trim().split(/[?#]/)[0];
  if (/^https?:\/\//i.test(s)) { try { s = new URL(s).pathname; } catch { s = "/"; } }
  s = "/" + s.replace(/^\/+/, "");
  s = s.replace(/\/{2,}/g, "/").toLowerCase();
  return s.length > 1 ? s.replace(/\/+$/, "") || "/" : s;
}

/** Destination: absolute http(s) URL as is, otherwise a normalised-but-case-preserving site path (query/hash kept). */
export function normTarget(t: string): string {
  const s = (t || "").trim();
  if (/^https?:\/\//i.test(s)) return s;
  const [path, rest] = [s.split(/[?#]/)[0], s.slice(s.split(/[?#]/)[0].length)];
  const p = "/" + path.replace(/^\/+/, "").replace(/\/{2,}/g, "/");
  return (p.length > 1 ? p.replace(/\/+$/, "") : p) + rest;
}

export type CompiledRedirects = { exact: Map<string, RedirectRule>; wild: { prefix: string; rule: RedirectRule }[] };

export function compileRedirects(rules: RedirectRule[]): CompiledRedirects {
  const exact = new Map<string, RedirectRule>();
  const wild: CompiledRedirects["wild"] = [];
  for (const r of rules) {
    if (r.enabled === false) continue;
    if (r.from.endsWith("*")) wild.push({ prefix: r.from.slice(0, -1), rule: r });
    else exact.set(r.from, r);
  }
  wild.sort((a, b) => b.prefix.length - a.prefix.length); // longest prefix wins
  return { exact, wild };
}

/** Destination for `pathname`, or null. A trailing "*" in `from` captures the rest and replaces a "*" in `to` (or is appended when `to` ends with "/*"). */
export function matchRedirect(c: CompiledRedirects, pathname: string): { to: string; code: number } | null {
  const key = normPath(pathname);
  const hit = c.exact.get(key);
  if (hit) return { to: hit.to, code: hit.code };
  for (const w of c.wild) {
    if (key.startsWith(w.prefix)) {
      const rest = key.slice(w.prefix.length);
      const to = w.rule.to.includes("*") ? w.rule.to.replace("*", rest) : w.rule.to;
      return { to, code: w.rule.code };
    }
  }
  return null;
}

/** Problems with a rule set: loops, chains, self redirects, duplicates. Messages are plain language. */
export function checkRedirects(rules: RedirectRule[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const map = new Map(rules.filter((r) => !r.from.endsWith("*")).map((r) => [r.from, r.to]));
  for (const r of rules) {
    if (seen.has(r.from)) out.push(`Duplicate rule for ${r.from}: only the last one is used.`);
    seen.add(r.from);
    if (normPath(r.to) === r.from && !/^https?:/i.test(r.to)) out.push(`${r.from} redirects to itself.`);
    let cur = r.to, hops = 0;
    while (map.has(normPath(cur)) && hops < 6) { cur = map.get(normPath(cur))!; hops++; if (normPath(cur) === r.from) { out.push(`Loop: ${r.from} comes back to itself.`); break; } }
    if (hops === 1 && !out.some((m) => m.includes(r.from))) out.push(`Chain: ${r.from} goes through another redirect before the final page. Point it straight at the final URL.`);
  }
  return Array.from(new Set(out)).slice(0, 30);
}
