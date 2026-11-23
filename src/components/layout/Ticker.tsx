import Link from "next/link";

/** CSS-only marquee of key links. The duplicate row is hidden from assistive tech. */
export function Ticker({ label = "Latest", items, className = "" }: { label?: string; items: { label: string; href: string }[]; className?: string }) {
  if (!items.length) return null;
  return (
    <div className={`ticker ${className}`.trim()} aria-label={label}>
      <span className="lab">{label}</span>
      <div className="tk" style={{ animationDuration: `${Math.max(300, items.length * 70)}s` }}>
        {items.map((t, i) => <Link key={`a${i}`} href={t.href}>{t.label}</Link>)}
        {items.map((t, i) => <Link key={`b${i}`} href={t.href} aria-hidden="true" tabIndex={-1}>{t.label}</Link>)}
        {items.map((t, i) => <Link key={`c${i}`} href={t.href} aria-hidden="true" tabIndex={-1}>{t.label}</Link>)}
        {items.map((t, i) => <Link key={`d${i}`} href={t.href} aria-hidden="true" tabIndex={-1}>{t.label}</Link>)}
      </div>
    </div>
  );
}
