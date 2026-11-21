import Link from "next/link";
import { CATEGORY_LABEL, type CollegeListItem } from "@/data/colleges";

function initials(s: string) {
  const w = s.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  return (w.length > 1 ? w.slice(0, 3).map((x) => x[0]).join("") : (w[0] ?? "").slice(0, 4)).toUpperCase();
}

/** Listing card. Uses the global .cc card look from the original site. */
export default function CollegeCard({ c }: { c: CollegeListItem }) {
  return (
    <article className="cc min-w-0">
      <div className="im !aspect-auto !py-5 !text-[32px]" aria-hidden="true">{initials(c.shortName)}</div>
      <div className="bd">
        <div className="flex flex-wrap gap-1.5">
          <span className="chip">{CATEGORY_LABEL[c.category]}</span>
          <span className="chip !bg-[#FFF4D6] !text-[#8a5a00]">{c.ownership}</span>
        </div>
        <h3 className="!min-h-0 mt-1">
          <Link href={`/colleges/${c.slug}`} className="[overflow-wrap:anywhere]">{c.name}</Link>
        </h3>
        <p className="!flex-none">
          {c.city}
          {c.state && c.state !== c.city ? `, ${c.state}` : ""}
        </p>
        {c.top.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Top programmes">
            {c.top.map((p) => (
              <li key={p} className="rounded-md border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[12.5px] font-medium text-[var(--navy)]">{p}</li>
            ))}
            {c.extra > 0 && <li className="px-1 py-0.5 text-[12.5px] text-[var(--muted)]">+{c.extra} more</li>}
          </ul>
        )}
        <p className="!flex-none text-[14px]">
          <span className="font-semibold text-[var(--navy)]">Approx. fee: </span>
          {c.feeText ? <span>{c.feeText}</span> : <span>Fee on request</span>}
        </p>
        <div className="ac mt-auto pt-2">
          <Link href={`/colleges/${c.slug}`} className="btn ghost">View details<span className="sr-only"> of {c.name}</span></Link>
          <button type="button" className="btn" data-enq={c.name}>Enquire<span className="sr-only"> about {c.name}</span></button>
        </div>
      </div>
    </article>
  );
}
