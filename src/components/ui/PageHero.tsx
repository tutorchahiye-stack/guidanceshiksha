import Link from "next/link";
import type { ReactNode } from "react";
import { Breadcrumb, type Crumb } from "./Breadcrumb";

export type HeroAction = { label: string; href: string; variant?: "primary" | "yel" | "out" };

/** Inner-page banner: breadcrumbs + h1 + subtitle + optional action buttons / extra content. */
export function PageHero({ title, subtitle, crumbs, actions, children }: { title: string; subtitle?: string; crumbs?: Crumb[]; actions?: HeroAction[] | ReactNode; children?: ReactNode }) {
  return (
    <header className="ph2">
      <div className="wrap">
        {crumbs && crumbs.length > 0 && <Breadcrumb crumbs={crumbs} />}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
        {children}
        {Array.isArray(actions) && actions.length > 0 && typeof actions[0] === "object" && actions[0] !== null && "href" in (actions[0] as object) ? (
          <div className="acts">
            {(actions as HeroAction[]).map((a) => (
              <Link key={a.label} href={a.href} className={`btn ${a.variant === "yel" ? "yel" : a.variant === "out" ? "out" : ""}`}>{a.label}</Link>
            ))}
          </div>
        ) : actions ? (
          <div className="acts">{actions as ReactNode}</div>
        ) : null}
      </div>
    </header>
  );
}
