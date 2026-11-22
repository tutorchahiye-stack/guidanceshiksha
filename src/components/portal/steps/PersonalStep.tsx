"use client";

import { GENDERS } from "../constants";
import { usePortal } from "../context";
import { Field } from "../fields";
import { FLOW } from "../flow";
import { Icon } from "../Icon";
import { StepShell, type StepProps } from "./StepShell";

/** Personal details (parents, date of birth, gender). The basic details given at sign-up (name, mobile, e-mail) are shown, not asked again. */
export function PersonalStep({ n, total, save }: StepProps) {
  const { store } = usePortal();
  const u = store.me();
  if (!u) return null;
  return (
    <StepShell n={n} total={total} icon="user" title={FLOW[n - 1].title} onSubmit={(d) => save(d)}>
      <div className="full cs-basic" aria-label="Your basic details">
        <b><Icon name="check" /> Basic details (from sign-up)</b>
        <span>{u.name}</span><span>+91 {u.mobile}{u.mobileVerified ? " (verified)" : ""}</span><span>{u.email}</span>
      </div>
      <Field name="father" label="Father Name" icon="user" defaultValue={u.father} extra={{ autoComplete: "off" }} />
      <Field name="mother" label="Mother Name" icon="user" defaultValue={u.mother} extra={{ autoComplete: "off" }} />
      <Field name="dob" label="Date of Birth" type="date" defaultValue={u.dob} extra={{ max: new Date().toISOString().slice(0, 10), min: "1960-01-01", autoComplete: "bday" }} />
      <Field name="gender" label="Gender" type="select" options={GENDERS} defaultValue={u.gender} />
    </StepShell>
  );
}
