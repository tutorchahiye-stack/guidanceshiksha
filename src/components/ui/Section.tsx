import type { ReactNode } from "react";

/** Standard page section: optional heading, constrained width, optional alternate background. */
export function Section({ id, title, subtitle, alt, children, className = "" }: { id?: string; title?: string; subtitle?: string; alt?: boolean; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`${alt ? "alt" : ""} ${className}`.trim()} aria-labelledby={id && title ? `${id}-h` : undefined}>
      <div className="wrap">
        {title && (
          <div className="sec-h">
            <h2 id={id ? `${id}-h` : undefined}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
