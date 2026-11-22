/** Tiny dependency-free fuzzy matcher. Scores: exact 100 > prefix 90 > word-start 80 > initials 72 > substring 65 > subsequence ~45 > typo ~30. */
const STOP = new Set(["and", "of", "in", "for", "the", "a", "an", "to", "at", "on"]);

/** Lowercase, punctuation to spaces ("B.Tech" -> "b tech"). */
export const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const squash = (s: string) => norm(s).replace(/ /g, "");

function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let lo = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < lo) lo = v;
    }
    if (lo > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

function isSubseq(q: string, t: string): boolean {
  let i = 0;
  for (let j = 0; j < t.length && i < q.length; j++) if (t[j] === q[i]) i++;
  return i === q.length;
}

/** Score a single compact query token against a text. 0 = no match. */
function scoreTokenRaw(qc: string, text: string): number {
  const t = norm(text);
  if (!t || !qc) return 0;
  const tc = t.replace(/ /g, "");
  if (tc === qc) return 100;
  if (tc.startsWith(qc)) return 90;
  const words = t.split(" ");
  if (words.some((w) => w.startsWith(qc))) return 80;
  const ini = words.filter((w) => !STOP.has(w)).map((w) => w[0]).join("");
  const iniAll = words.map((w) => w[0]).join("");
  const shortName = words.length <= 8;
  if (shortName && qc.length >= 2 && (ini.startsWith(qc) || iniAll.startsWith(qc))) return 72;
  if (shortName && qc.length >= 3 && (ini.includes(qc) || iniAll.includes(qc))) return 60;
  if (qc.length >= 2 && tc.includes(qc)) return 65;
  if (qc.length >= 3 && tc.length <= qc.length * 6 && isSubseq(qc, tc)) return 45 - Math.min(10, Math.floor((tc.length - qc.length) / 8));
  if (qc.length >= 4) {
    const max = qc.length >= 7 ? 2 : 1;
    let best = max + 1;
    for (const w of words) {
      best = Math.min(best, lev(qc, w, max), lev(qc, w.slice(0, qc.length), max));
      if (best === 0) break;
    }
    if (best <= max) return 32 - best * 6;
  }
  return 0;
}

/** Raw score with a small bonus for short targets (titles beat long keyword strings). */
function scoreToken(qc: string, text: string): number {
  const r = scoreTokenRaw(qc, text);
  if (r <= 0 || r >= 100) return r;
  const len = norm(text).replace(/ /g, "").length;
  return Math.max(1, r - Math.min(8, Math.floor(len / 14)));
}

export type FuzzyField = { text: string; weight?: number };

/** Score an item (title first, then secondary fields). Multi-word queries need every word to match somewhere. */
export function fuzzyScore(query: string, fields: (string | FuzzyField)[]): number {
  const q = norm(query);
  if (!q) return 0;
  const fs = fields.map((f) => (typeof f === "string" ? { text: f, weight: 1 } : { weight: 1, ...f }));
  const whole = squash(q);
  let best = 0;
  for (const f of fs) best = Math.max(best, scoreToken(whole, f.text) * f.weight!);
  const tokens = q.split(" ");
  if (tokens.length > 1) {
    let sum = 0;
    for (const tk of tokens) {
      let b = 0;
      for (const f of fs) b = Math.max(b, scoreToken(tk, f.text) * f.weight!);
      if (!b) { sum = 0; break; }
      sum += b;
    }
    best = Math.max(best, sum / tokens.length);
  }
  return best;
}

/** Filter + rank. `fieldsOf` returns the searchable fields (title first, weight 1; keywords ~0.8). */
export function fuzzyRank<T>(query: string, items: T[], fieldsOf: (it: T) => (string | FuzzyField)[], limit = 50): T[] {
  const out: { it: T; s: number; i: number }[] = [];
  items.forEach((it, i) => { const s = fuzzyScore(query, fieldsOf(it)); if (s > 0) out.push({ it, s, i }); });
  out.sort((a, b) => b.s - a.s || a.i - b.i);
  return out.slice(0, limit).map((x) => x.it);
}

/** Split text into [segment, matched] pairs for highlighting. */
export function highlight(text: string, query: string): [string, boolean][] {
  const q = norm(query);
  if (!q || !text) return [[text, false]];
  const idx: number[] = [];
  let compact = "";
  for (let i = 0; i < text.length; i++) { const c = text[i].toLowerCase(); if (/[a-z0-9]/.test(c)) { compact += c; idx.push(i); } }
  const mark = new Set<number>();
  const whole = q.replace(/ /g, "");
  const find = (tok: string): boolean => {
    const p = compact.indexOf(tok);
    if (p >= 0) { for (let k = p; k < p + tok.length; k++) mark.add(idx[k]); return true; }
    return false;
  };
  if (!find(whole)) {
    let any = false;
    for (const tk of q.split(" ")) any = find(tk) || any;
    if (!any) {
      // initials
      const starts: number[] = [];
      for (let i = 0; i < text.length; i++) if (/[A-Za-z0-9]/.test(text[i]) && (i === 0 || !/[A-Za-z0-9]/.test(text[i - 1]))) starts.push(i);
      const words = starts.map((s) => text.slice(s).match(/^[A-Za-z0-9]+/)![0].toLowerCase());
      const keep = starts.map((_, i) => i).filter((i) => !STOP.has(words[i]));
      if (keep.map((i) => words[i][0]).join("").startsWith(whole)) keep.slice(0, whole.length).forEach((i) => mark.add(starts[i]));
      else if (isSubseq(whole, compact)) { let qi = 0; for (let j = 0; j < compact.length && qi < whole.length; j++) if (compact[j] === whole[qi]) { mark.add(idx[j]); qi++; } }
    }
  }
  if (!mark.size) return [[text, false]];
  const out: [string, boolean][] = [];
  for (let i = 0; i < text.length; i++) {
    const m = mark.has(i);
    if (out.length && out[out.length - 1][1] === m) out[out.length - 1][0] += text[i]; else out.push([text[i], m]);
  }
  return out;
}
