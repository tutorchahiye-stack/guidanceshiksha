"use client";

import { useState } from "react";
import { GEO } from "../constants";
import { Field } from "../fields";
import { val } from "../types";
import { StepShell, type StepProps } from "./StepShell";

/** Step 1 – State / City / Pincode / Full address. City "Other" asks for a free-text city. */
export function AddressStep({ n, total, app, save }: StepProps) {
  const savedCity = val(app, "city");
  const savedState = val(app, "state");
  const inList = (st: string, c: string) => (GEO[st] ?? []).includes(c);
  const [state, setState] = useState(savedState);
  const [city, setCity] = useState(savedCity ? (inList(savedState, savedCity) ? savedCity : "Other") : "");
  const [cityOther, setCityOther] = useState(val(app, "cityOther") || (savedCity && !inList(savedState, savedCity) ? savedCity : ""));
  const other = city === "Other";

  return (
    <StepShell n={n} total={total} icon="pin" title="Address Details" onSubmit={(d) => {
      return save({ ...d, city: d.city === "Other" ? d.cityOther.trim() : d.city, cityOther: d.cityOther });
    }}>
      <Field name="state" label="State / UT" type="select" options={Object.keys(GEO)} value={state}
        onChange={(e) => { setState(e.target.value); setCity(""); }} />
      <Field name="city" label="City" type="select" options={GEO[state] ?? []} emptyLabel="Select city" value={city} onChange={(e) => setCity(e.target.value)} />
      <div className="full" hidden={!other}>
        <label htmlFor="pt-city-other">Your City <i aria-hidden="true">*</i></label>
        <input id="pt-city-other" name="cityOther" value={cityOther} required={other} onChange={(e) => setCityOther(e.target.value)} />
      </div>
      <Field name="pincode" label="Pincode" pattern="[0-9]{6}" placeholder="6-digit pincode" defaultValue={val(app, "pincode")} extra={{ inputMode: "numeric", maxLength: 6, autoComplete: "postal-code", title: "Enter a 6-digit pincode" }} />
      <Field name="addr" label="Full Address (house no., street, area)" type="textarea" defaultValue={val(app, "addr")} />
    </StepShell>
  );
}
