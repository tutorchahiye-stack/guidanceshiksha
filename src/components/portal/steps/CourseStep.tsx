"use client";

import { useState } from "react";
import { usePortal } from "../context";
import { Field } from "../fields";
import { val } from "../types";
import { StepShell, type StepProps } from "./StepShell";

/** Step 3 – Institution + Course. Options come from src/data/programmes.ts (per site). */
export function CourseStep({ n, total, app, save }: StepProps) {
  const { config } = usePortal();
  const saved = { inst: val(app, "inst"), course: val(app, "course") };
  const [inst, setInst] = useState(saved.inst);
  const [course, setCourse] = useState(saved.course);
  const programmes = config.institutions.find((i) => i.name === inst)?.programmes ?? [];

  return (
    <StepShell n={n} total={total} icon="cap" title="Course Preference" onSubmit={(d) => save(d)}>
      <Field name="inst" label={config.institutionLabel} type="select" options={config.institutions.map((i) => i.name)} full value={inst}
        onChange={(e) => {
          const next = e.target.value;
          const list = config.institutions.find((i) => i.name === next)?.programmes ?? [];
          setInst(next); setCourse(list.includes(saved.course) ? saved.course : "");
        }} />
      <Field name="course" label="Course" type="select" options={programmes} full value={course} onChange={(e) => setCourse(e.target.value)} />
    </StepShell>
  );
}
