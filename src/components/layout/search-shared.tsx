"use client";
import { useEffect, useState } from "react";
import { fuzzyRank, highlight } from "@/lib/fuzzy";

export type SearchType = "college" | "course" | "exam" | "notice" | "blog" | "page";
export type SearchItem = { t: SearchType; title: string; sub: string; url: string; kw: string };

export const TYPE_ORDER: SearchType[] = ["college", "course", "exam", "notice", "blog", "page"];
export const TYPE_LABEL: Record<SearchType, string> = { college: "Colleges", course: "Courses", exam: "Exams", notice: "Notices", blog: "Blog", page: "Pages" };

let cache: SearchItem[] | null = null;
let pending: Promise<SearchItem[]> | null = null;
/** Loads the site's search index once per page session. */
export function loadIndex(): Promise<SearchItem[]> {
  if (cache) return Promise.resolve(cache);
  pending ??= fetch("/api/public/search-index").then((r) => r.json()).then((j) => (cache = (j?.data?.items ?? j?.items ?? []) as SearchItem[])).catch(() => { pending = null; return [] as SearchItem[]; });
  return pending;
}
export function useSearchIndex(auto = false): { items: SearchItem[]; load: () => void; ready: boolean } {
  const [items, setItems] = useState<SearchItem[]>(cache ?? []);
  const load = () => { if (!cache) void loadIndex().then(setItems); };
  useEffect(() => { if (auto) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return { items, load, ready: items.length > 0 };
}

export const searchItems = (items: SearchItem[], q: string, limit = 60): SearchItem[] =>
  fuzzyRank(q, items, (i) => [{ text: i.title, weight: 1 }, { text: i.kw, weight: 0.8 }, { text: i.sub, weight: 0.6 }], limit);

export function Mark({ text, q }: { text: string; q: string }) {
  return <>{highlight(text, q).map(([s, m], i) => (m ? <mark key={i}>{s}</mark> : <span key={i}>{s}</span>))}</>;
}

const P: Record<SearchType, string> = {
  college: "M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6",
  course: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6",
  exam: "M9 3h6l1 2h3v16H5V5h3zM9 12l2 2 4-4",
  notice: "M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0",
  blog: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  page: "M7 3h8l4 4v14H7zM14 3v5h5",
};
export function TypeIcon({ t }: { t: SearchType }) {
  return <svg className="ss-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[t]} /></svg>;
}
