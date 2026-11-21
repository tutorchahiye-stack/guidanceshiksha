import type { ReactNode } from "react";
import PageHero, { type HeroAction } from "@/components/layout/PageHero";
import type { Crumb } from "@/components/ui/Breadcrumb";
import { ui } from "./meta";

/** Standard inner page: PageHero (breadcrumbs, title, actions) + constrained, mobile-first body. */
export default function PageShell({ title, subtitle, crumbs, actions, hero, narrow, children }: { title: string; subtitle?: string; crumbs: Crumb[]; actions?: HeroAction[]; hero?: ReactNode; narrow?: boolean; children: ReactNode }) {
  return (
    <>
      <PageHero title={title} subtitle={subtitle} crumbs={crumbs} actions={actions}>{hero}</PageHero>
      <div className={`${ui.section} min-w-0 ${narrow ? "max-w-3xl" : ""}`}>{children}</div>
    </>
  );
}
