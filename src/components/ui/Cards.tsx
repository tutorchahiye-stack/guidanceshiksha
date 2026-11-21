import Link from "next/link";
import { Icon } from "./Icon";

/** Icon + title + text feature card grid (why-us, benefits). */
export function FeatureGrid({ items }: { items: { icon: string; title: string; text: string }[] }) {
  return (
    <div className="why">
      {items.map((w) => (
        <div className="wy" key={w.title}>
          <span className="ib"><Icon n={w.icon} /></span>
          <h3>{w.title}</h3>
          <p>{w.text}</p>
        </div>
      ))}
    </div>
  );
}

/** Linked card: icon, title, description, arrow link. */
export function LinkCard({ href, icon, title, text }: { href: string; icon: string; title: string; text: string }) {
  return (
    <Link href={href} className="lc">
      <span className="ib"><Icon n={icon} /></span>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="lc-go">Explore <Icon n="arrow" /></span>
    </Link>
  );
}

export function StatsBar({ items }: { items: { icon: string; value: string; label: string }[] }) {
  return (
    <div className="cnt" role="list">
      {items.map((s) => (
        <div key={s.label} role="listitem">
          <Icon n={s.icon} />
          <b>{s.value}</b>
          <span>{s.label}</span>
        </div>
      ))}
    </div>
  );
}
