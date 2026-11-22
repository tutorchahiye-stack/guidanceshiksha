import Link from "next/link";
import "@/styles/colleges.css";
import { shortCourseName } from "./shortCourse";
import { CATEGORY_NAMES, type CIRow, type ExamOpt } from "@/lib/college-index";

/**
 * Compact college row: name, category + location, a few SHORT course names, one 'View details' button.
 * Everything else (established year, pincode, affiliation, exams, fees, intake) lives on the detail page.
 * `exams` / `showExams` are accepted for backward compatibility with existing callers and ignored.
 */
export default function CollegeRow({ r }: { r: CIRow; exams?: ExamOpt[]; showExams?: boolean }) {
  const where = [r.area, r.city].filter(Boolean).join(", ");
  const uniq = Array.from(new Set(r.top.map(shortCourseName)));
  const shown = uniq.slice(0, 4);
  const more = r.more + (uniq.length - shown.length);
  return (
    <article className="cr">
      <div className="cr-main">
        <h3 className="cr-name"><Link href={`/colleges/${r.s}`}>{r.n}</Link></h3>
        <p className="cr-meta">
          <span className="cr-b">{CATEGORY_NAMES[r.cat]}</span>
          <span><b>{where || r.city}</b></span>
        </p>
        {shown.length > 0 && (
          <ul className="cr-progs" aria-label="Top programmes">
            {shown.map((p) => <li key={p} className="cr-p">{p}</li>)}
            {more > 0 && <li className="cr-more">+{more} more</li>}
          </ul>
        )}
      </div>
      <div className="cr-side">
        <div className="cr-act">
          <Link href={`/colleges/${r.s}`} className="btn ghost">View details<span className="sr-only"> of {r.n}</span></Link>
        </div>
      </div>
    </article>
  );
}
