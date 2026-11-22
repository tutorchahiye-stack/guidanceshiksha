"use client";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { fmtDate, ui } from "./ui";

export type NewsCard = { slug: string; title: string; excerpt: string; date: string; category: string; type: "news" | "blog"; readMins: number };

const FILTERS = [["all", "All"], ["news", "News"], ["blog", "Blog"]] as const;

/** Filterable article grid: All / News / Blog + search. */
export default function NewsBrowser({ posts, hideFilter, other }: { posts: NewsCard[]; hideFilter?: boolean; other?: { href: string; label: string } }) {
  const uid = useId();
  const [f, setF] = useState<"all" | "news" | "blog">("all");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return posts.filter((p) => (f === "all" || p.type === f) && (!s || p.title.toLowerCase().includes(s) || p.excerpt.toLowerCase().includes(s)));
  }, [posts, f, q]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {hideFilter ? (other ? <Link href={other.href} className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--accent,#E0243A)] hover:underline">{other.label} &rarr;</Link> : <span />) : <div role="group" aria-label="Filter articles" className="flex gap-2">
          {FILTERS.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${f === k ? "border-[var(--navy,#0B2559)] bg-[var(--navy,#0B2559)] text-white" : "border-slate-300 bg-white text-[var(--navy,#0B2559)]"}`}>{l}</button>
          ))}
        </div>}
        <div className="sm:w-72">
          <label htmlFor={`${uid}-q`} className="sr-only">Search articles</label>
          <input id={`${uid}-q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles" className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        </div>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-slate-600">No articles found.</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <li key={p.slug}>
              <article className={`${ui.card} flex h-full min-w-0 flex-col`}>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className={`${ui.badge} ${p.type === "blog" ? "!bg-amber-100 !text-amber-800" : "!bg-blue-100 !text-blue-800"}`}>{p.type === "blog" ? "Blog" : "News"}</span>
                  <span className={ui.badge}>{p.category}</span>
                  <time dateTime={p.date}>{fmtDate(p.date)}</time>
                  <span>{p.readMins} min read</span>
                </div>
                <h2 className="mt-3 text-lg font-semibold leading-snug text-[var(--navy,#0B2559)]"><Link href={`/${p.type}/${p.slug}`} className="hover:underline">{p.title}</Link></h2>
                <p className="mt-2 text-sm text-slate-600">{p.excerpt}</p>
                <Link href={`/${p.type}/${p.slug}`} className="mt-auto pt-4 text-sm font-semibold text-[var(--accent,#E0243A)] hover:underline">Read article<span className="sr-only">: {p.title}</span> &rarr;</Link>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
