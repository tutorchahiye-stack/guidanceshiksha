"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { api, errMsg, useApi } from "@/components/admin/api";
import { topOf, plainAliases } from "@/components/admin/catalog/top";
import { Badge, CrudScreen, FormField, Icon, Modal, MultiSelect, PageHeader, Tabs, toOpts, useToast, type CrudCfg, type Opt } from "@/components/admin/ui";

type CourseOpts = { departments: { id: string; title: string }[]; courses: { id: string; name: string; level: string; departmentId: string | null; ipuProgrammeCode: string | null }[]; ipuCodes: { code: string; label: string }[] };
const LEVELS = toOpts(["UG", "PG", "Diploma", "PhD", "Certificate"]);

export default function CoursesPage() {
  return <Guard feature="colleges"><Courses /></Guard>;
}

function Courses() {
  const [tab, setTab] = useState<"courses" | "departments">("courses");
  const [merge, setMerge] = useState(false);
  const { can } = useAdmin();
  const o = useApi<CourseOpts>("courses/options");
  const deptOpts: Opt[] = useMemo(() => (o.data?.departments ?? []).map((d) => ({ value: d.id, label: d.title })), [o.data]);
  const deptName = (id: string | null) => deptOpts.find((d) => d.value === id)?.label ?? "-";

  const courses: CrudCfg = {
    noun: "course", path: "courses/courses", sort: "name", search: "Search course, code or short name", subtitle: "Programme catalog: every college programme links to one of these", hideHeader: true,
    bulk: [{ label: "Activate", patch: { active: true } }, { label: "Deactivate", patch: { active: false } }],
    columns: [
      { key: "name", header: "Course", primary: true, sortKey: "name", render: (r) => <div><p className="font-semibold">{r.name} {topOf(r.aliases).isTop && <Badge tone="accent">Top</Badge>}</p><p className="a-muted text-[12px]">{r.shortName ?? r.slug}</p></div> },
      { key: "level", header: "Level", sortKey: "level", render: (r) => r.level },
      { key: "dept", header: "Department", render: (r) => deptName(r.departmentId) },
      { key: "dur", header: "Duration", render: (r) => r.durationText ?? "-" },
      { key: "code", header: "IPU code", sortKey: "ipuProgrammeCode", render: (r) => r.ipuProgrammeCode ?? "-" },
      { key: "active", header: "Status", render: (r) => <Badge tone={r.active ? "ok" : "neutral"}>{r.active ? "Active" : "Inactive"}</Badge> },
    ],
    filters: [
      { key: "visibleOn", label: "Visible on", all: "Visible on: any site", options: [{ value: "guidance", label: "Guidance" }, { value: "jee", label: "JEE" }, { value: "cuet", label: "CUET" }] }, { key: "level", label: "Level", all: "All levels", options: LEVELS }, { key: "departmentId", label: "Department", all: "All departments", options: deptOpts },
      { key: "top", label: "Top", all: "Top: any", options: [{ value: "true", label: "Top courses only" }] }, { key: "noDepartment", label: "Dept", all: "Department: any", options: [{ value: "true", label: "No department" }] },
      { key: "active", label: "Status", all: "Status: any", options: [{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }] },
    ],
    fields: [
      { name: "name", label: "Course name", req: true, wide: true, placeholder: "B.Tech (Computer Science & Engineering)" }, { name: "shortName", label: "Short name", placeholder: "B.Tech CSE" },
      { name: "level", label: "Level", type: "select", req: true, options: LEVELS }, { name: "departmentId", label: "Department", type: "select", options: deptOpts }, { name: "stream", label: "Stream", placeholder: "Science / Commerce / Arts" },
      { name: "durationText", label: "Duration", placeholder: "4 years" }, {
        name: "ipuProgrammeCode", label: "IPU programme code", hint: "The CET/programme code on ipu.ac.in (e.g. 131)",
        custom: (row, set, ok) => (
          <div><input className="a-input" list="ipu-codes" disabled={!ok} value={row.ipuProgrammeCode ?? ""} onChange={(e) => set({ ipuProgrammeCode: e.target.value })} />
            <datalist id="ipu-codes">{(o.data?.ipuCodes ?? []).map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}</datalist></div>
        ), toBody: (r) => (String(r.ipuProgrammeCode ?? "").trim() || null),
      },
      { name: "eligibility", label: "Eligibility", type: "textarea", wide: true }, { name: "shortDescription", label: "Short description", type: "textarea", wide: true },
      { name: "aliasList", bodyKey: "aliases", label: "Also known as (comma separated)", type: "tags", wide: true, hint: "Other names people search for. Used to match imports and search.", toBody: (r) => r.aliasList ?? plainAliases(r.aliases) },
      { name: "isTop", label: "Top course (shown first on the website)", type: "checkbox" }, { name: "topOrder", label: "Top course order (1 = first)", type: "number", showIf: (r) => !!r.isTop },
      { name: "active", label: "Active (visible on the website)", type: "checkbox" },
    ],
    blank: () => ({ name: "", level: "UG", departmentId: "", aliasList: [], isTop: false, topOrder: 0, active: true }),
    extraActions: can("colleges", "edit") ? <button type="button" className="a-btn" onClick={() => setMerge(true)}><Icon name="check" size={16} />Merge duplicates</button> : null,
  };
  const departments: CrudCfg = {
    noun: "department", path: "courses/departments", sort: "sortOrder", search: "Search department", subtitle: "Groups of courses (Engineering, Management ...)", hideHeader: true,
    bulk: [{ label: "Activate", patch: { active: true } }, { label: "Deactivate", patch: { active: false } }],
    columns: [
      { key: "title", header: "Department", primary: true, sortKey: "title", render: (r) => <b>{r.title}</b> }, { key: "n", header: "Courses", render: (r) => (o.data?.courses ?? []).filter((c) => c.departmentId === r.id).length },
      { key: "order", header: "Order", sortKey: "sortOrder", render: (r) => r.sortOrder }, { key: "active", header: "Status", render: (r) => <Badge tone={r.active ? "ok" : "neutral"}>{r.active ? "Active" : "Hidden"}</Badge> },
    ],
    fields: [{ name: "title", label: "Department name", req: true, wide: true }, { name: "blurb", label: "Short intro", type: "textarea", wide: true }, { name: "eligibility", label: "Eligibility", type: "textarea", wide: true }, { name: "sortOrder", label: "Order", type: "number" }, { name: "active", label: "Active (visible on the website)", type: "checkbox" }],
    blank: () => ({ title: "", blurb: "", eligibility: "", sortOrder: 0, active: true }),
    confirmDelete: "Delete the selected department(s)? Their courses stay but lose the department.",
  };

  return (
    <>
      <PageHeader title="Courses & departments" subtitle="The master list of programmes. Colleges pick from here; menus, filters and the footer read from here." />
      <Tabs label="Catalog" tabs={[{ key: "courses", label: "Courses" }, { key: "departments", label: "Departments" }]} value={tab} onChange={setTab} />
      <div className="mt-3">{o.data ? <CrudScreen key={tab} cfg={tab === "courses" ? courses : departments} /> : <p className="a-muted">Loading...</p>}</div>
      {merge && o.data && <MergeModal courses={o.data.courses} onClose={() => setMerge(false)} onDone={() => { setMerge(false); o.reload(); }} />}
    </>
  );
}

function MergeModal({ courses, onClose, onDone }: { courses: CourseOpts["courses"]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [keep, setKeep] = useState("");
  const [dups, setDups] = useState<string[]>([]);
  const [info, setInfo] = useState<any>(null);
  const opts = courses.map((c) => ({ value: c.id, label: `${c.name} (${c.level})`, hint: c.ipuProgrammeCode ?? "" }));
  const run = async (dryRun: boolean) => {
    try {
      const r = (await api<any>("courses/merge", { body: { keepId: keep, mergeIds: dups, dryRun } })).data;
      if (dryRun) setInfo(r); else { toast(`Merged ${r.courses} course(s)`); onDone(); }
    } catch (e) { toast(errMsg(e)); }
  };
  return (
    <Modal open onClose={onClose} title="Merge duplicate courses" subtitle="Colleges and exams linked to the duplicates move to the course you keep. Duplicate names become aliases."
      footer={<>
        <button type="button" className="a-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="a-btn" disabled={!keep || !dups.length} onClick={() => void run(true)}>Check impact</button>
        <button type="button" className="a-btn a-btn-danger" disabled={!keep || !dups.length || !info} onClick={() => { if (window.confirm(`Merge ${dups.length} course(s) into the kept course? This cannot be undone.`)) void run(false); }}>Merge</button>
      </>}>
      <div className="flex flex-col gap-4">
        <FormField label="1. Course to keep">{(id) => <select id={id} className="a-select" value={keep} onChange={(e) => { setKeep(e.target.value); setInfo(null); setDups((d) => d.filter((x) => x !== e.target.value)); }}><option value="">Choose...</option>{opts.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>}</FormField>
        <FormField label="2. Duplicates to merge into it">{() => <MultiSelect options={opts.filter((o) => o.value !== keep)} value={dups} onChange={(v) => { setDups(v); setInfo(null); }} placeholder="Search duplicates..." />}</FormField>
        {info && <p className="a-card p-3">This will merge {info.courses} course(s): {info.programmesMoved} college programme(s) move, {info.programmesDroppedAsDuplicate} duplicate programme(s) are dropped.</p>}
      </div>
    </Modal>
  );
}
