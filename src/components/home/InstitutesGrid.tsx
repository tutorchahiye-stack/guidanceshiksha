import Link from "next/link";
import Image from "next/image";
import type { ParticipatingInstitute } from "@/sites/types";
import { COLLEGES } from "@/data/colleges";

const initials = (n: string) => n.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "I";
const known = new Set((COLLEGES as unknown as { slug: string }[]).map((c) => c.slug));

/** Logo tile (next/image when `logo` is set, text badge otherwise); links to the college page when the slug matches, else to `url`. */
export function InstituteTile({ i, detailed, known: extra }: { i: ParticipatingInstitute; detailed?: boolean; known?: string[] }) {
  const inner = (
    <>
      <span className="grid h-16 w-full place-items-center">
        {i.logo ? (
          <Image src={i.logo} alt={`${i.name} logo`} width={200} height={100} className="h-16 w-auto max-w-full object-contain" />
        ) : (
          <span className="grid h-14 min-w-14 place-items-center rounded-xl bg-[var(--navy)] px-3 font-[family-name:var(--f-head)] text-lg font-bold text-white" aria-hidden="true">{initials(i.name)}</span>
        )}
      </span>
      <span className="mt-2 block text-center text-[14px] font-semibold leading-snug text-[var(--navy)]">{i.name}</span>
      {(detailed || i.city) && i.city && <span className="block text-center text-[13px] text-[var(--muted)]">{i.city}</span>}
    </>
  );
  const cls = "flex h-full flex-col items-center justify-center rounded-xl border border-[#e2e8f2] bg-white p-4 transition hover:border-[var(--navy)] hover:shadow-md";
  if (known.has(i.slug) || extra?.includes(i.slug)) return <Link className={cls} href={`/colleges/${i.slug}`}>{inner}</Link>;
  if (i.url) return <a className={cls} href={i.url} target="_blank" rel="noopener noreferrer">{inner}</a>;
  return <div className={cls}>{inner}</div>;
}

export function InstitutesGrid({ items, detailed, known }: { items: ParticipatingInstitute[]; detailed?: boolean; known?: string[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))] gap-3">
      {items.map((i) => <li key={i.slug} className="flex min-w-0 [&>*]:w-full"><InstituteTile i={i} detailed={detailed} known={known} /></li>)}
    </ul>
  );
}
