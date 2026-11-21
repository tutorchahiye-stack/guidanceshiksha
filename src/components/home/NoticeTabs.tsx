"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export type TabNotice = { title: string; date?: string; href: string; source?: string };
export type TabData = { label: string; items: TabNotice[]; viewAll?: { label: string; href: string } };

const fmt = (d?: string) => {
  if (!d) return null;
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return null;
  return { day: String(t.getUTCDate()).padStart(2, "0"), mon: t.toLocaleString("en-IN", { month: "short", timeZone: "UTC" }), yr: String(t.getUTCFullYear()) };
};

/** Tabbed notices panel (arrow keys switch tabs). Panels stay in the DOM so content is crawlable. */
export function NoticeTabs({ tabs }: { tabs: TabData[] }) {
  const uid = useId();
  const [a, setA] = useState(0);
  const onKey = (e: React.KeyboardEvent, k: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const nk = (k + d + tabs.length) % tabs.length;
    setA(nk);
    document.getElementById(`${uid}-t${nk}`)?.focus();
  };
  return (
    <div className="card nl2">
      <div className="tabs" role="tablist" aria-label="Notice categories">
        {tabs.map((t, k) => (
          <button key={t.label} id={`${uid}-t${k}`} type="button" role="tab" aria-selected={a === k} aria-controls={`${uid}-p${k}`} tabIndex={a === k ? 0 : -1} className={a === k ? "on" : ""} onClick={() => setA(k)} onKeyDown={(e) => onKey(e, k)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t, k) => (
        <div key={t.label} id={`${uid}-p${k}`} role="tabpanel" aria-labelledby={`${uid}-t${k}`} className={`nlist ${a === k ? "on" : ""}`} hidden={a !== k}>
          {t.items.length === 0 && <p className="src" style={{ padding: "14px 0" }}>No updates right now. Please check back soon.</p>}
          {t.items.map((n) => {
            const d = fmt(n.date);
            const ext = /^https?:/.test(n.href);
            return (
              <div className="nitem" key={n.title + n.href}>
                <div className="d" aria-hidden="true">{d ? <><b>{d.day}</b>{d.mon} {d.yr}</> : <Icon n="bell" />}</div>
                <div>
                  <h3 style={{ fontSize: 15 }}>
                    {ext ? <a href={n.href} target="_blank" rel="noopener noreferrer">{n.title}</a> : <Link href={n.href}>{n.title}</Link>}
                  </h3>
                  {n.source && <p className="src">Source: {n.source}</p>}
                </div>
              </div>
            );
          })}
          {t.viewAll && <p className="vall-w"><Link className="vall" href={t.viewAll.href}>{t.viewAll.label} <Icon n="arrow" /></Link></p>}
        </div>
      ))}
    </div>
  );
}
