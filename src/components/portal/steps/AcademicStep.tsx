"use client";

import { useMemo, useState } from "react";
import { BOARDS, CATEGORIES, CLASS_STATUS, STREAMS, makeYears } from "../constants";
import { Field } from "../fields";
import { val, type Application } from "../types";
import { StepShell, type StepProps } from "./StepShell";

type Marks = { m: string; t: string };

/** Marks for one class (10th / 12th) with the auto-calculated percentage; fields change with the Passed / Appearing choice. */
function ClassGroup({ x, app, years, marks, onMarks, status, onStatus }: { x: 10 | 12; app: Application; years: string[]; marks: Marks; onMarks: (m: Marks) => void; status: string; onStatus: (s: string) => void }) {
  const pct = marks.m && marks.t ? ((Number(marks.m) / Number(marks.t)) * 100).toFixed(2) : "";
  const appearing = status === "Appearing";
  const expYears = [String(new Date().getFullYear()), String(new Date().getFullYear() + 1), String(new Date().getFullYear() + 2)];
  return (
    <div className="full pt-grp">
      <h3>Class {x}th Details</h3>
      <div className="enq">
        <div className="full">
          <label id={`st-l${x}`}>Class {x} status <i aria-hidden="true">*</i></label>
          <div className="pt-seg" role="radiogroup" aria-labelledby={`st-l${x}`}>
            {CLASS_STATUS.map(([v]) => (
              <label key={v} className={status === v ? "on" : ""}>
                <input type="radio" name={`s${x}st`} value={v} required checked={status === v} onChange={() => onStatus(v)} />
                {v === "Appearing" && x === 12 ? "Appearing (2027)" : v}
              </label>
            ))}
          </div>
          {appearing && <p className="pt-note pt-help">Result awaited. Marks, roll number and the marksheet are not required now - you can upload the {x}th marksheet later after results.</p>}
        </div>
        <Field name={"b" + x} label="Board Name" type="select" options={val(app, "b" + x) && !BOARDS.includes(val(app, "b" + x)) ? [...BOARDS, val(app, "b" + x)] : BOARDS} defaultValue={val(app, "b" + x)} />
        <Field name={"s" + x} label="School Name" defaultValue={val(app, "s" + x)} />
        <Field name={"sa" + x} label="School Address" full defaultValue={val(app, "sa" + x)} />
        {x === 12 && <Field name="st12" label="Stream" type="select" options={STREAMS} defaultValue={val(app, "st12")} />}
        {appearing ? (
          <Field name={"ey" + x} label="Expected Passing Year" type="select" options={expYears} optional defaultValue={val(app, "ey" + x)} />
        ) : (
          <>
            <Field name={"r" + x} label="Roll Number" extra={{ autoCapitalize: "characters" }} defaultValue={val(app, "r" + x)} />
            <Field name={"y" + x} label="Passing Year" type="select" options={years} defaultValue={val(app, "y" + x)} />
            <Field name={"m" + x} label="Marks Obtained" type="number" extra={{ min: 0, step: 0.01, inputMode: "decimal" }} value={marks.m} onChange={(e) => onMarks({ ...marks, m: e.target.value })} />
            <Field name={"t" + x} label="Total Marks (out of)" type="number" placeholder="e.g. 500" extra={{ min: 1, step: 1, inputMode: "numeric" }} value={marks.t} onChange={(e) => onMarks({ ...marks, t: e.target.value })} />
            <Field name={"p" + x} label="Percentage (auto)" readOnly value={pct} />
          </>
        )}
      </div>
    </div>
  );
}

/** Step 2 – Class 10th & 12th details + category. */
export function AcademicStep({ n, total, app, save }: StepProps) {
  const years = useMemo(makeYears, []);
  const [m10, setM10] = useState<Marks>({ m: val(app, "m10"), t: val(app, "t10") });
  const [m12, setM12] = useState<Marks>({ m: val(app, "m12"), t: val(app, "t12") });
  // Older applications have no status saved -> treated as Passed.
  const [st10, setSt10] = useState(val(app, "s10st") || "Passed");
  const [st12, setSt12] = useState(val(app, "s12st") || "Passed");

  return (
    <StepShell n={n} total={total} icon="book" title="Academic Details" onSubmit={(d) => {
      const status: Record<number, string> = { 10: st10, 12: st12 };
      const out = { ...d } as Record<string, string>;
      for (const x of [10, 12]) {
        if (status[x] === "Appearing") {
          // clear result fields so nothing stale is kept / shown / required
          for (const k of ["r", "y", "m", "t", "p"]) out[k + x] = "";
        } else {
          out["ey" + x] = "";
          if (+d["m" + x] > +d["t" + x]) return `Class ${x}th: marks obtained cannot be more than total marks.`;
        }
      }
      return save(out);
    }}>
      <datalist id="boards">{BOARDS.map((b) => <option key={b} value={b} />)}</datalist>
      <ClassGroup x={10} app={app} years={years} marks={m10} onMarks={setM10} status={st10} onStatus={setSt10} />
      <ClassGroup x={12} app={app} years={years} marks={m12} onMarks={setM12} status={st12} onStatus={setSt12} />
      <Field name="cat" label="Category" type="select" options={CATEGORIES} full defaultValue={val(app, "cat") || "General"} />
    </StepShell>
  );
}
