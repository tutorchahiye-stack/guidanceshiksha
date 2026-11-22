"use client";
import { useState } from "react";
import { useApi, useDebounced } from "../api";

type C = { id: string; name: string; city?: string | null };

/** Search-and-add picker for colleges. `selected` = chosen colleges (id + name). */
export function CollegePicker({ selected, onChange, disabled }: { selected: C[]; onChange: (v: C[]) => void; disabled?: boolean }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const res = useApi<C[]>(dq.trim().length >= 2 ? "colleges" : null, { q: dq.trim(), pageSize: 10, sort: "name", order: "asc" });
  const have = new Set(selected.map((s) => s.id));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {selected.length === 0 && <span className="a-muted text-[13px]">No colleges linked yet.</span>}
        {selected.map((c) => (
          <span key={c.id} className="a-badge" data-tone="accent">{c.name}{!disabled && <button type="button" className="ml-1" aria-label={`Remove ${c.name}`} onClick={() => onChange(selected.filter((x) => x.id !== c.id))}>×</button>}</span>
        ))}
      </div>
      {!disabled && (
        <>
          <input className="a-input" type="search" placeholder="Type 2+ letters to search colleges..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search colleges" />
          {(res.data ?? []).filter((c) => !have.has(c.id)).length > 0 && (
            <div className="a-card p-1">
              {(res.data ?? []).filter((c) => !have.has(c.id)).map((c) => (
                <button key={c.id} type="button" className="block w-full rounded px-2 py-1.5 text-left text-[13.5px] hover:bg-[var(--a-surface2)]" onClick={() => { onChange([...selected, { id: c.id, name: c.name, city: c.city }]); setQ(""); }}>
                  + {c.name} <span className="a-muted">{c.city ?? ""}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
