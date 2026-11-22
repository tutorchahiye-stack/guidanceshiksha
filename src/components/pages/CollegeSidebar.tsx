import Link from "next/link";
import "@/styles/colleges.css";
import { Icon } from "@/components/ui/Icon";
import { CATEGORY_NAMES, type CIRow } from "@/lib/college-index";

export type SectionLink = { id: string; label: string };

/** Left sidebar of the college detail page (BMGI look): section nav, snapshot, register CTA, official site. Short bullets only. */
export default function CollegeSidebar({ r, sections, official }: { r: CIRow; sections: SectionLink[]; official?: string }) {
  return (
    <aside className="side" aria-label={`${r.sn} quick links`}>
      <nav className="card hidden min-[1000px]:block" aria-label="Sections">
        <h3>On this page</h3>
        <ul className="bl">{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.label}</a></li>)}</ul>
      </nav>
      <div className="card">
        <h3>Snapshot</h3>
        <table className="kf">
          <tbody>
            <tr><td>Category</td><td>{CATEGORY_NAMES[r.cat]}</td></tr>
            <tr><td>Ownership</td><td>{r.own}</td></tr>
            <tr><td>City</td><td>{r.city}</td></tr>
            {r.est && <tr><td>Established</td><td>{r.est}</td></tr>}
            <tr><td>Programmes</td><td>{r.p.length}</td></tr>
            <tr><td>Approx. fee</td><td>{r.fee ?? "On request"}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="card hp">
        <h3>Apply / Register Now</h3>
        <p className="text-[14.5px] text-[#dbe5fb]">Free admission guidance for this college.</p>
        <Link href="/registration" className="btn yel mt-3 w-full">Apply / Register Now</Link>
        {official && <a href={official} target="_blank" rel="noopener noreferrer nofollow"><Icon n="arrow" />Visit official website<span className="sr-only"> (opens in a new tab)</span></a>}
      </div>
    </aside>
  );
}
