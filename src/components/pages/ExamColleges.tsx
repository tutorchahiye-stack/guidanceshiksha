import Link from "next/link";
import "@/styles/colleges.css";
import { CATEGORY_NAMES, type CIRow } from "@/lib/college-index";

/** Robust compact list of colleges accepting an exam: one bounded row each, long names wrap, nothing can overflow. */
export default function ExamColleges({ rows, max = 12 }: { rows: CIRow[]; max?: number }) {
  return (
    <ul className="xc">
      {rows.slice(0, max).map((r) => (
        <li key={r.s}>
          <Link href={`/colleges/${r.s}`} className="xc-r">
            <span className="xc-n">{r.n}</span>
            <span className="xc-m">{[r.city, CATEGORY_NAMES[r.cat]].filter(Boolean).join(" · ")}</span>
            <span className="xc-go" aria-hidden="true">View</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
