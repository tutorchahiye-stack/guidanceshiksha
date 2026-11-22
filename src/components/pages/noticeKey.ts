/** Stable, URL-safe id of a notice for our own /notices/[id] page (FNV-1a hash of url + title). Same on server and client. */
export function noticeKey(n: { url: string; title: string }): string {
  let h = 0x811c9dc5;
  const s = `${n.url}|${n.title}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36).padStart(7, "0");
}

export const NOTICE_TYPES: [string, RegExp][] = [
  ["B.Tech", /b\.?\s?tech|engineering|jee|lateral/i],
  ["BBA / MBA", /\bbba\b|\bmba\b|management|pgdm/i],
  ["BCA / MCA", /\bbca\b|\bmca\b|computer appl/i],
  ["Law", /\bllb\b|\bllm\b|\blaw\b|clat/i],
  ["Medical", /nurs|pharm|medical|neet|bpt|physio|mbbs|bds|ayush/i],
  ["Design / Arch", /design|b\.?\s?arch|nata|uceed/i],
  ["PG / PhD", /\bm\.?\s?tech|\bm\.?\s?sc|\bm\.?\s?com|\bphd\b|post ?graduate|\bpg\b/i],
  ["UG / CUET", /\bcuet\b|\bug\b|undergraduate|b\.?\s?com|b\.?\s?sc|\bb\.?a\b/i],
];
