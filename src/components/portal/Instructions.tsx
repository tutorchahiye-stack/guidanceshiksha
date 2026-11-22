"use client";

import { useState } from "react";
import { INFO } from "./constants";
import { usePortal } from "./context";
import { DocList } from "./DocList";
import { Badge, CardHead } from "./fields";
import { Icon } from "./Icon";
import { resumeRoute } from "./flow";
import { go } from "./router";

/** Instructions (all must be ticked) + the documents checklist, then I Agree → sign-up. */
export function Instructions() {
  const { store } = usePortal();
  const [checked, setChecked] = useState<boolean[]>(() => INFO.map(() => false));
  const all = checked.every(Boolean);

  return (
    <div className="card pt-card pt-wide">
      <CardHead icon="file" title="Instructions" />
      <label className="tc2 all">
        <input type="checkbox" checked={all} onChange={(e) => setChecked(INFO.map(() => e.target.checked))} />
        <span><b>Select all</b></span>
      </label>
      <ol className="ins">
        {INFO.map((t, i) => (
          <li key={i}>
            <label className="tc2">
              <input type="checkbox" checked={checked[i]} onChange={(e) => setChecked((c) => c.map((v, j) => (j === i ? e.target.checked : v)))} />
              <span>{t}</span>
            </label>
          </li>
        ))}
      </ol>
      <div className="pt-docs">
        <h3><Icon name="filecheck" /> Documents You Will Need</h3>
        <p className="pt-leg"><Badge level="r" /> must be uploaded &nbsp; <Badge level="c" /> only for reserved category &nbsp; <Badge level="o" /> upload if you have it &nbsp; <Badge level="n" /> Class 10 / 12 marksheet while that class result is awaited (upload later after results)</p>
        <DocList />
      </div>
      <div className="pt-act">
        <button type="button" className="btn ghost" onClick={() => go("login")}>Disagree</button>
        <button type="button" className="btn" disabled={!all} onClick={() => { store.setAgreed(); const me = store.me(); go(me ? resumeRoute(me) : "signup"); }}>I Agree &amp; Continue</button>
      </div>
    </div>
  );
}
