"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../api";
import { GEO } from "../constants";
import { Field } from "../fields";
import { normState } from "../flow";
import { val } from "../types";
import { StepShell, type StepProps } from "./StepShell";

type GeoState = { slug: string; name: string };
type GeoCity = { name: string };
type PinInfo = { state: string; district: string | null; city: string | null; areas: string[]; offices: string[] } | null;

const GEO_KEYS = Object.keys(GEO);
const stateKey = (name: string): string => GEO_KEYS.find((k) => normState(k) === normState(name)) ?? "";

/** Address: state / city dropdowns (geo tables), pincode lookup that fills state + city, full address. City "Other" asks for free text. */
export function AddressStep({ n, total, app, save }: StepProps) {
  const savedCity = val(app, "city");
  const savedState = val(app, "state");
  const [state, setState] = useState(savedState);
  const [extra, setExtra] = useState<string[]>([]); // DB cities not in the fixed list
  const [city, setCity] = useState(savedCity);
  const [cityOther, setCityOther] = useState(val(app, "cityOther") && !(GEO[savedState] ?? []).includes(savedCity) ? val(app, "cityOther") : "");
  const [pin, setPin] = useState(val(app, "pincode"));
  const [pinNote, setPinNote] = useState("");
  const [areas, setAreas] = useState<string[]>([]);
  const states = useRef<GeoState[] | null>(null);

  const fixed = GEO[state] ?? [];
  const options = Array.from(new Set([...fixed.filter((c) => c !== "Other"), ...extra])).sort((a, b) => a.localeCompare(b));
  const inOptions = (c: string) => options.includes(c);
  const other = city === "Other" || (city !== "" && !inOptions(city));

  // DB cities of the chosen state (merged with the fixed list)
  useEffect(() => {
    if (!state) { setExtra([]); return; }
    let live = true;
    (async () => {
      try {
        if (!states.current) states.current = await apiFetch<GeoState[]>("/api/student/geo?kind=states");
        const s = states.current.find((x) => normState(x.name) === normState(state));
        if (!s) return;
        const cs = await apiFetch<GeoCity[]>(`/api/student/geo?kind=cities&state=${encodeURIComponent(s.slug)}`);
        if (live) setExtra(cs.map((c) => c.name));
      } catch { /* the fixed list still works */ }
    })();
    return () => { live = false; };
  }, [state]);

  // pincode -> state + city
  useEffect(() => {
    setAreas([]);
    if (!/^[1-9]\d{5}$/.test(pin)) { setPinNote(""); return; }
    let live = true;
    apiFetch<PinInfo>(`/api/student/geo?kind=pincode&pincode=${pin}`).then((info) => {
      if (!live) return;
      if (!info) { setPinNote("Pincode not found in our list. You can still continue by choosing state and city."); return; }
      const key = stateKey(info.state);
      if (key) setState(key);
      const guess = info.city || info.district || "";
      if (guess) setCity(guess);
      setAreas(info.areas);
      setPinNote(`${info.offices[0] ? info.offices[0] + ", " : ""}${info.district ?? info.city ?? ""}, ${info.state}`);
    }).catch(() => { if (live) setPinNote(""); });
    return () => { live = false; };
  }, [pin]);

  return (
    <StepShell n={n} total={total} icon="pin" title="Address Details" onSubmit={(d) => {
      const typed = other ? (city === "Other" ? cityOther : city).trim() : "";
      const finalCity = other ? typed : city;
      const list = GEO[d.state] ?? [];
      // a city that comes from the DB but not from the fixed list is sent as "typed" so the server rule (listed or typed) holds
      return save({ ...d, city: finalCity, cityOther: list.includes(finalCity) ? "" : finalCity });
    }}>
      <Field name="pincode" label="Pincode (we will fill state & city)" pattern="[0-9]{6}" placeholder="6-digit pincode" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} full
        extra={{ inputMode: "numeric", maxLength: 6, autoComplete: "postal-code", title: "Enter a 6-digit pincode" }} />
      {pinNote && <p className="full pt-note pt-help" role="status">{pinNote}</p>}
      <Field name="state" label="State / UT" type="select" options={GEO_KEYS} value={state} onChange={(e) => { setState(e.target.value); setCity(""); setCityOther(""); }} />
      <Field name="city" label="City / District" type="select" options={[...options, "Other"]} emptyLabel="Select city" value={other && city !== "Other" ? "Other" : city} onChange={(e) => setCity(e.target.value)} />
      <div className="full" hidden={!other}>
        <label htmlFor="pt-city-other">Your City <i aria-hidden="true">*</i></label>
        <input id="pt-city-other" name="cityOther" value={city === "Other" || !city ? cityOther : city} required={other} onChange={(e) => { setCityOther(e.target.value); setCity(e.target.value || "Other"); }} />
      </div>
      <Field name="addr" label="Full Address (house no., street, area)" type="textarea" defaultValue={val(app, "addr")} />
      {areas.length > 0 && (
        <div className="full cp-areas"><span>Nearby areas (tap to add):</span>
          {areas.slice(0, 8).map((a) => <button type="button" key={a} onClick={(e) => { const ta = (e.currentTarget.closest("form")?.querySelector("textarea[name=addr]") as HTMLTextAreaElement | null); if (ta && !ta.value.includes(a)) { ta.value = ta.value ? `${ta.value}, ${a}` : a; ta.dispatchEvent(new Event("input", { bubbles: true })); } }}>{a}</button>)}
        </div>
      )}
    </StepShell>
  );
}
