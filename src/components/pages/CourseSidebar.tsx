import Link from "next/link";
import "@/styles/colleges.css";

export type SideSection = { id: string; label: string };

/** Left sidebar for course / exam detail pages (BMGI look): section nav, quick facts, register CTA. */
export default function CourseSidebar({ sections, facts }: { sections: SideSection[]; facts: [string, string][] }) {
  return (
    <aside className="side" aria-label="Quick links">
      <nav className="card hidden min-[1000px]:block" aria-label="Sections">
        <h3>On this page</h3>
        <ul className="bl">{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.label}</a></li>)}</ul>
      </nav>
      <div className="card">
        <h3>Quick facts</h3>
        <table className="kf"><tbody>{facts.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>
      </div>
      <div className="card hp">
        <h3>Apply / Register Now</h3>
        <p className="text-[14.5px] text-[#dbe5fb]">Free counselling and admission guidance.</p>
        <Link href="/registration" className="btn yel mt-3 w-full">Apply / Register Now</Link>
      </div>
    </aside>
  );
}
