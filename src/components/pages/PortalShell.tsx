import type { ReactNode } from "react";
import PageShell from "./PageShell";
import SubNav from "./SubNav";
import { crumbs } from "./meta";
import "@/styles/portal-ui.css";

const ITEMS = [
  { label: "Portal home", href: "/portal" },
  { label: "Dates", href: "/portal/dates" },
  { label: "Instructions", href: "/portal/instructions" },
  { label: "Syllabus", href: "/portal/syllabus" },
  { label: "Sample papers", href: "/portal/sample-papers" },
  { label: "Mock test", href: "/portal/mock-test" },
  { label: "Admit card", href: "/portal/admit-card" },
  { label: "Centre & mode", href: "/portal/centres" },
  { label: "Answer key", href: "/portal/answer-key" },
  { label: "Result", href: "/portal/result" },
  { label: "Score card", href: "/portal/scorecard" },
  { label: "Scholarship", href: "/portal/scholarship" },
  { label: "Merit list", href: "/portal/merit-list" },
  { label: "Counselling", href: "/portal/counselling" },
  { label: "Helpdesk", href: "/portal/helpdesk" },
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
