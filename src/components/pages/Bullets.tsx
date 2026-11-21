import { Icon } from "@/components/ui/Icon";

/** Checklist-style bullet list (the global CSS resets list styles, so markers are drawn explicitly). */
export default function Bullets({ items, className = "" }: { items: string[]; className?: string }) {
  return (
    <ul className={`space-y-2 text-[15px] text-slate-700 ${className}`}>
      {items.map((t) => (
        <li key={t} className="flex gap-2.5">
          <Icon n="check" className="mt-1 shrink-0 text-[var(--accent,#E0243A)]" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{t}</span>
        </li>
      ))}
    </ul>
  );
}
