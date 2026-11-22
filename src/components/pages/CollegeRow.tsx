import Link from "next/link";
import "@/styles/colleges.css";
import { shortCourseName } from "./shortCourse";
import { CATEGORY_NAMES, feeLabel, type CIRow, type ExamOpt } from "@/lib/college-index";

const examName = (exams: ExamOpt[] | undefined, s: string) => exams?.find((e) => e.slug === s)?.name ?? s.replace(/-/g, " ").toUpperCase();

/** Compact one-line-style college row (no image): name + badges, location, affiliation, top programmes, fee, actions. Works in server and client trees. */
export default function CollegeRow({ r, exams, showExams = true }: { r: CIRow; exams?: ExamOpt[]; showExams?: boolean }) {
  const where = [r.area, r.city, r.st && r.st !== r.city ? r.st : ""].filter(Boolean).join(", ");
  return (
    <article className="cr">
      <div className="cr-main">
        <h3 className="cr-name"><Link href={`/colleges/${r.s}`}>{r.n}</Link></h3>
        <div className="cr-badges">
          <span className="cr-b">{CATEGORY_NAMES[r.cat]}</span>
          <span className="cr-b o">{r.own}</span>
          {r.reg !== "other" && <span className="cr-b g">{r.reg === "delhi" ? "Delhi" : "NCR"}</span>}
        </div>
        <p className="cr-meta">
          <span><b>{where || r.city}</b>{r.pin ? ` · ${r.pin}` : ""}</span>
          {r.aff && r.affG !== "Not stated" && <span>{r.affG}</span>}
          {r.est && <span>Est. {r.est}</span>}
        </p>
        {r.top.length > 0 && (
          <ul className="cr-progs" aria-label="Top programmes">
            {r.top.map((p) => <li key={p} className="cr-p" title={p}>{shortCourseName(p)}</li>)}
            {r.more > 0 && <li className="cr-more">+{r.more} more</li>}
          </ul>
        )}
        {showExams && r.ex.length > 0 && (
          <p className="cr-ex"><b>{r.exD ? "Usually via: " : "Accepts: "}</b>{r.ex.slice(0, 4).map((s) => examName(exams, s)).join(", ")}</p>
        )}
      </div>
      <div className="cr-side">
        <p className="cr-fee"><b>{feeLabel(r)}</b>{r.fee ? "approx. fee" : "ask the college"}</p>
        <div className="cr-act">
          <Link href={`/colleges/${r.s}`} className="btn ghost">View details<span className="sr-only"> of {r.n}</span></Link>
          <button type="button" className="btn" data-enq={r.n}>Enquire<span className="sr-only"> about {r.n}</span></button>
        </div>
      </div>
    </article>
  );
}
