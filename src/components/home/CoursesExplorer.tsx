"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import "@/styles/home.css";

export type CourseCard = { name: string; slug?: string | null; level?: string; duration?: string };
export type DeptData = { slug: string; title: string; icon: string; courses: CourseCard[] };

const POPULAR = "popular";

/** Department chips + top course cards. All panels are rendered (crawlable); chips only toggle visibility. */
export function CoursesExplorer({ depts }: { depts: DeptData[] }) {
  const [sel, setSel] = useState(POPULAR);
  const popular = depts.flatMap((d) => d.courses.slice(0, 2).map((c) => ({ ...c, d }))).slice(0, 12);
  const panels = [{ id: POPULAR, title: "Popular", icon: "star", items: popular, all: "/courses" }, ...depts.map((d) => ({ id: d.slug, title: d.title, icon: d.icon, items: d.courses.slice(0, 12).map((c) => ({ ...c, d })), all: `/courses#${d.slug}` }))];
  return (
    <div>
      <div className="hm-chips" role="group" aria-label="Course departments">
        {panels.map((p) => (
          <button key={p.id} type="button" aria-pressed={sel === p.id} onClick={() => setSel(p.id)}><Icon n={p.icon} />{p.title}</button>
        ))}
      </div>
      {panels.map((p) => (
        <div key={p.id} hidden={sel !== p.id}>
          <div className="hm-cg">
            {p.items.map((c) => (
              <article className="hm-cc" key={p.id + c.name}>
                <div className="top">
                  <span className="ib"><Icon n={c.d.icon} /></span>
                  <h3>{c.slug ? <Link href={`/colleges/course/${c.slug}`}>{c.name}</Link> : c.name}</h3>
                </div>
                <div className="meta">
                  <span>{c.d.title}</span>
                  {c.level && <span>{c.level}</span>}
                  {c.duration && <span>{c.duration}</span>}
                </div>
                <div className="hm-ac">
                  {c.slug && <Link href={`/colleges/course/${c.slug}`}>Colleges</Link>}
                  <button type="button" data-enq={c.name}>Enquire</button>
                </div>
              </article>
            ))}
          </div>
          <p className="hm-vall"><Link className="btn navy" href={p.all}>{p.id === POPULAR ? "View all courses" : `All ${p.title} courses`} <Icon n="arrow" /></Link></p>
        </div>
      ))}
    </div>
  );
}
