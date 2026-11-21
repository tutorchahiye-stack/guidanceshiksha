import Link from "next/link";

export type LinkItem = { label: string; href: string; sub?: string };

/** Grid of internal link cards (uses the global .pc look). */
export default function LinkGrid({ title, items, id, cols = 260 }: { title: string; items: LinkItem[]; id?: string; cols?: number }) {
  if (!items.length) return null;
  return (
    <section className="mt-10" aria-labelledby={id ? `${id}-h` : undefined}>
      <h2 id={id ? `${id}-h` : undefined} className="text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl">{title}</h2>
      <ul className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fill,minmax(min(100%,${cols}px),1fr))` }}>
        {items.map((it) => (
          <li key={it.href + it.label} className="min-w-0">
            <Link href={it.href} className="pc !gap-2 !py-2.5">
              <span className="min-w-0">
                <b className="!text-[14.5px] [overflow-wrap:anywhere]">{it.label}</b>
                {it.sub && <span>{it.sub}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
