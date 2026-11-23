"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo } from "react";
import { Guard } from "@/components/admin/AdminProvider";
import { useApi } from "@/components/admin/api";
import { CollegePicker } from "@/components/admin/catalog/CollegePicker";
import { Badge, CrudScreen, MultiSelect, type CrudCfg } from "@/components/admin/ui";

export default function ExamsPage() {
  return <Guard feature="colleges"><Exams /></Guard>;
}

function Exams() {
  const o = useApi<{ courses: { id: string; name: string; level: string }[] }>("courses/options");
  const courseOpts = useMemo(() => (o.data?.courses ?? []).map((c) => ({ value: c.id, label: c.name, hint: c.level })), [o.data]);
  const cfg: CrudCfg = {
    title: "Exams", noun: "exam", path: "exams", sort: "sortOrder", search: "Search exam, full name or body", subtitle: "Entrance exams shown on the website and linked to courses and colleges",
    bulk: [{ label: "Publish", patch: { published: true } }, { label: "Unpublish", patch: { published: false } }],
    columns: [
      { key: "name", header: "Exam", primary: true, sortKey: "name", render: (r) => <div><p className="font-semibold">{r.name}</p><p className="a-muted text-[12px]">{r.fullName ?? r.slug}</p></div> },
      { key: "body", header: "Conducted by", render: (r) => r.conductingBody ?? "-" }, { key: "group", header: "Group", render: (r) => r.examGroup ?? "-" },
      { key: "order", header: "Order", sortKey: "sortOrder", render: (r) => r.sortOrder },
      { key: "pub", header: "Status", render: (r) => <Badge tone={r.published ? "ok" : "neutral"}>{r.published ? "Active" : "Hidden"}</Badge> },
    ],
    filters: [{ key: "visibleOn", label: "Visible on", all: "Visible on: any site", options: [{ value: "guidance", label: "Guidance" }, { value: "jee", label: "JEE" }, { value: "cuet", label: "CUET" }] }, { key: "published", label: "Status", all: "Status: any", options: [{ value: "true", label: "Active" }, { value: "false", label: "Hidden" }] }],
    fields: [
      { name: "name", label: "Short name", req: true, placeholder: "JEE Main" }, { name: "fullName", label: "Full name" },
      { name: "examGroup", label: "Group", placeholder: "Engineering / University Admissions / Management" }, { name: "conductingBody", label: "Conducting body", placeholder: "NTA" },
      { name: "level", label: "Level", placeholder: "National / State / University" }, { name: "mode", label: "Mode", placeholder: "Computer based" },
      { name: "website", label: "Official website", type: "url", wide: true }, { name: "short", label: "One-line summary", wide: true },
      { name: "about", label: "About the exam", type: "textarea", wide: true }, { name: "usedFor", label: "Used for (courses / programmes)", type: "lines", wide: true },
      { name: "eligibilityText", label: "Eligibility (paragraph)", type: "textarea", wide: true }, { name: "eligibility", label: "Eligibility (bullet points)", type: "lines", wide: true },
      { name: "documents", label: "Documents needed", type: "lines", wide: true }, { name: "pattern", label: "Exam pattern", type: "lines", wide: true },
      { name: "verify", label: "Important dates & notice links", type: "lines", wide: true, hint: "One per line, e.g. 'Registration: Nov-Dec' or a notice URL. Shown under 'verify on the official site'." },
      {
        name: "courseIds", label: "Linked courses", wide: true, hint: "Courses this exam is accepted for.",
        custom: (row, set, ok) => <MultiSelect options={courseOpts} disabled={!ok} value={row.courseIds ?? (row.courses ?? []).map((c: any) => c.id)} onChange={(v) => set({ courseIds: v })} placeholder="Search courses..." />,
        toBody: (r) => r.courseIds,
      },
      {
        name: "collegeIds", label: "Linked colleges", wide: true, hint: "Colleges that accept this exam.",
        custom: (row, set, ok) => <CollegePicker disabled={!ok} selected={row.collegePick ?? row.colleges ?? []} onChange={(v) => set({ collegePick: v, collegeIds: v.map((x) => x.id) })} />,
        toBody: (r) => r.collegeIds,
      },
      { name: "sortOrder", label: "Order", type: "number" }, { name: "published", label: "Active (visible on the website)", type: "checkbox" },
    ],
    blank: () => ({ name: "", sortOrder: 0, published: true, usedFor: [], eligibility: [], documents: [], pattern: [], verify: [] }),
  };
  return o.data ? <CrudScreen cfg={cfg} /> : <p className="a-muted">Loading...</p>;
}
