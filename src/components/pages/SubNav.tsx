"use client";
import Link from "next/link";
import { useSitePath } from "@/lib/use-site-path";

/** Pill sub-navigation for a group of pages (admission/*, portal/*). Horizontally scrollable on phones. */
export default function SubNav({ items, label }: { items: { label: string; href: string }[]; label: string }) {
  const path = useSitePath();
  return (
    <nav aria-label={label} className="-mx-4 mb-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max min-w-full gap-2 sm:w-auto sm:flex-wrap">
        {items.map((it) => {
          const on = path === it.href;
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={on ? "page" : undefined} className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition ${on ? "border-[var(--navy,#0B2559)] bg-[var(--navy,#0B2559)] text-white" : "border-slate-300 bg-white text-[var(--navy,#0B2559)] hover:border-[var(--navy,#0B2559)]"}`}>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
