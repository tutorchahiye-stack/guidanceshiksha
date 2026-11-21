import type { ReactNode } from "react";
import PageShell from "./PageShell";
import SubNav from "./SubNav";
import { crumbs } from "./meta";

const ITEMS = [
  { label: "Portal home", href: "/portal" },
  { label: "Admit card", href: "/portal/admit-card" },
  { label: "Mock test", href: "/portal/mock-test" },
  { label: "Syllabus", href: "/portal/syllabus" },
  { label: "Result", href: "/portal/result" },
  { label: "Scholarship", href: "/portal/scholarship" },
];

/** Layout for the JEE/CUET examination portal pages: hero + portal sub-navigation. */
export default function PortalShell({ title, subtitle, label, children }: { title: string; subtitle?: string; label?: string; children: ReactNode }) {
  return (
    <PageShell title={title} subtitle={subtitle} crumbs={label ? crumbs({ label: "Examination Portal", href: "/portal" }, { label }) : crumbs({ label: "Examination Portal" })}>
      <SubNav items={ITEMS} label="Examination portal" />
      {children}
    </PageShell>
  );
}
