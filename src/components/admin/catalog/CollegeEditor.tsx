"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/** Step-by-step college form: Basics, Location, Programmes, Fees & Exams, Official source, Contact, Visibility. */
import { useMemo, useRef, useState } from "react";
import { api, errMsg, useApi } from "../api";
import { MediaPicker } from "../media/MediaPicker";
import { Button, ConfirmDialog, Drawer, FormRow, Modal, MultiSelect, Stepper, useToast, useUnsavedWarning, toOpts } from "../ui";

export type CollegeRow = Record<string, any>;
const CATS = [{ value: "ipu", label: "IPU affiliated" }, { value: "ncr-private", label: "NCR private" }, { value: "deemed", label: "Deemed university" }];
const OWNERSHIP = toOpts(["Private", "Government", "Deemed", "Aided"]);
const LEVELS = toOpts(["UG", "PG", "Diploma", "PhD", "Certificate"]);
const TABS = [{ key: "basics", label: "1. Basics" }, { key: "location", label: "2. Location" }, { key: "programmes", label: "3. Programmes" }, { key: "fees", label: "4. Fees & exams" }, { key: "source", label: "5. Official source" }, { key: "contact", label: "6. Contact" }, { key: "visibility", label: "7. Visibility" }] as const;
type TabKey = (typeof TABS)[number]["key"];

export const blankCollege = (): CollegeRow => ({
  name: "", shortName: "", slug: "", category: "ncr-private", ownership: "Private", established: "", affiliation: "", approvals: [], ipuCode: "", stateId: "", cityId: "", areaId: "", pincodeId: null, pincode: "", address: "",
  latitude: null, longitude: null, website: "", approxFeeText: "", approxFeeSourceUrl: "", sources: [], about: "", highlights: [], contactPhone: "", contactEmail: "", verified: false, featured: false, hidden: false, sortOrder: 0,
  fetchedAt: null, programmes: [], exams: [], logoKey: null, logoMediaId: null, logoUrl: null,
});

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const tags = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
const nn = (s: unknown) => { const v = typeof s === "string" ? s.trim() : s; return v === "" || v === undefined ? null : v; };
const dateIn = (iso: string | null | undefined) => (iso ? String(iso).slice(0, 10) : "");

/** Pull lat/lng out of a pasted Google Maps link ("@28.59,77.04" or "?q=28.59,77.04"). */
export function parseMapLink(url: string): { lat: number; lng: number } | null {
  const m = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? url.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/) ?? url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null;
}

export function CollegeEditor({ edit, setEdit, canEdit, canDelete, onSaved, onDelete }: { edit: CollegeRow | null; setEdit: (c: CollegeRow | null) => void; canEdit: boolean; canDelete: boolean; onSaved: () => void; onDelete: (id: string) => void }) {
  if (!edit) return null;
  return <Editor key={edit.id || "new"} edit={edit} setEdit={setEdit} canEdit={canEdit} canDelete={canDelete} onSaved={onSaved} onDelete={onDelete} />;
}

function Editor({ edit, setEdit, canEdit, canDelete, onSaved, onDelete }: { edit: CollegeRow; setEdit: (c: CollegeRow | null) => void; canEdit: boolean; canDelete: boolean; onSaved: () => void; onDelete: (id: string) => void }) {
  const toast = useToast();
  const [tab, setTab] = useState<TabKey>("basics");
  const [err, setErr] = useState("");
  const [bulk, setBulk] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const initial = useRef(JSON.stringify(edit));
  const dirty = JSON.stringify(edit) !== initial.current;
  useUnsavedWarning(dirty);
  const close = () => { if (dirty) setConfirmClose(true); else setEdit(null); };
  const [lookupMsg, setLookupMsg] = useState("");
  const [mapLink, setMapLink] = useState("");
  const geo = useApi<{ states: any[]; cities: any[]; areas: any[] }>("geo/options", edit.cityId ? { cityId: edit.cityId } : undefined);
  const co = useApi<{ departments: any[]; courses: any[] }>("courses/options");
  const ex = useApi<any[]>("exams/options");
  const set = (p: CollegeRow) => setEdit({ ...edit, ...p });
  const cities = useMemo(() => (geo.data?.cities ?? []).filter((c) => !edit.stateId || c.stateId === edit.stateId), [geo.data, edit.stateId]);
  const deptTitle = (id: string | null) => co.data?.departments.find((d) => d.id === id)?.title ?? "General";
  const progs: any[] = edit.programmes ?? [];
  const setProg = (i: number, p: Record<string, unknown>) => set({ programmes: progs.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const dis = !canEdit;

  const txt = (k: string, label: string, o: { wide?: boolean; type?: string; hint?: string; placeholder?: string } = {}) => (
    <div className={o.wide ? "sm:col-span-2" : ""}><FormRow label={label} help={o.hint}>{(id) => <input id={id} className="a-input" type={o.type ?? "text"} placeholder={o.placeholder} disabled={dis} value={edit[k] ?? ""} onChange={(e) => set({ [k]: e.target.value })} />}</FormRow></div>
  );
  const sel = (k: string, label: string, opts: { value: string; label: string }[], o: { empty?: string; onChange?: (v: string) => void } = {}) => (
    <FormRow label={label}>{(id) => (
      <select id={id} className="a-select" disabled={dis} value={edit[k] ?? ""} onChange={(e) => (o.onChange ? o.onChange(e.target.value) : set({ [k]: e.target.value }))}>
        {o.empty !== undefined && <option value="">{o.empty}</option>}{opts.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
      </select>
    )}</FormRow>
  );
  const sw = (k: string, label: string) => <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" disabled={dis} checked={!!edit[k]} onChange={(e) => set({ [k]: e.target.checked })} />{label}</label>;

  const lookup = async () => {
    setLookupMsg("");
    try {
      const r = (await api<any>("geo/lookup", { query: { pincode: String(edit.pincode ?? "").trim() } })).data;
      if (!r.found) { setLookupMsg("Pincode not found in the pincode list. You can still pick state and city manually, or add it under Locations > Pincodes."); set({ pincodeId: null }); return; }
      const s = r.suggestion;
      set({ pincodeId: s.pincodeId, stateId: s.stateId ?? edit.stateId, cityId: s.cityId ?? edit.cityId, areaId: r.areas[0]?.id ?? "" });
      setLookupMsg(`Filled: ${s.cityName ?? "-"}, ${s.stateName}${r.areas.length ? ` (area: ${r.areas[0].name})` : ""}. Check the dropdowns below.`);
    } catch (e) { setLookupMsg(errMsg(e)); }
  };
  const applyMap = (v: string) => { setMapLink(v); const p = parseMapLink(v); if (p) set({ latitude: p.lat, longitude: p.lng }); };

  const save = async () => {
    setErr("");
    if (!String(edit.name).trim()) { setTab("basics"); setErr("College name is required"); return; }
    const body: any = {
      name: edit.name.trim(), shortName: nn(edit.shortName), category: edit.category, ownership: nn(edit.ownership), established: nn(edit.established), affiliation: nn(edit.affiliation), approvals: edit.approvals ?? [],
      ipuCode: nn(edit.ipuCode), stateId: nn(edit.stateId), cityId: nn(edit.cityId), areaId: nn(edit.areaId), pincodeId: edit.pincodeId ?? null, pincode: nn(edit.pincode), address: nn(edit.address),
      latitude: edit.latitude === "" ? null : edit.latitude ?? null, longitude: edit.longitude === "" ? null : edit.longitude ?? null,
      website: nn(edit.website), approxFeeText: nn(edit.approxFeeText), approxFeeSourceUrl: nn(edit.approxFeeSourceUrl), sources: edit.sources ?? [], about: nn(edit.about), highlights: edit.highlights ?? [],
      contactPhone: nn(edit.contactPhone), contactEmail: nn(edit.contactEmail), verified: !!edit.verified, featured: !!edit.featured, hidden: !!edit.hidden, sortOrder: Number(edit.sortOrder) || 0,
      fetchedAt: edit.fetchedAt ? new Date(edit.fetchedAt).toISOString() : null, logoKey: edit.logoKey ?? null, logoMediaId: edit.logoMediaId ?? null,
      programmes: progs.filter((p) => String(p.name).trim()).map((p) => ({
        id: p.id, courseId: p.courseId ?? null, name: p.name.trim(), dept: String(p.dept || "General").trim(), level: p.level || "UG", duration: nn(p.duration), intake: nn(p.intake),
        seats: p.seats === "" || p.seats == null ? null : Number(p.seats), annualFeePaise: p.feeRupees === "" || p.feeRupees == null ? (p.annualFeePaise ?? null) : Math.round(Number(p.feeRupees) * 100), feeSourceUrl: nn(p.feeSourceUrl), active: p.active !== false,
      })),
      exams: (edit.exams ?? []).map((x: any) => ({ examId: x.examId, note: x.note ?? null, sourceUrl: x.sourceUrl ?? null })),
    };
    if (edit.slug) body.slug = edit.slug;
    try {
      if (edit.id) await api(`colleges/${edit.id}`, { method: "PATCH", body }); else await api("colleges", { body });
      toast(edit.id ? "College saved" : "College added");
      onSaved();
    } catch (e) {
      const m = errMsg(e);
      setErr(m);
      if (/website|source|url|link/i.test(m)) setTab(/fee/i.test(m) ? "fees" : "source");
      else if (/pincode/i.test(m)) setTab("location");
      else if (/email|phone/i.test(m)) setTab("contact");
    }
  };

  const idx = TABS.findIndex((t) => t.key === tab);
  return (
    <Drawer open onClose={close} title={edit.id ? edit.name : "Add a college"} subtitle={edit.id ? `/${edit.slug}` : "Fill the steps one by one. Only the name is required to start."}
      footer={<>
        {edit.id && canDelete && <Button variant="danger" className="mr-auto" onClick={() => setConfirmDel(true)}>Delete</Button>}
        <Button variant="ghost" onClick={close}>Cancel</Button>
        <Button disabled={idx === 0} onClick={() => setTab(TABS[idx - 1].key)}>Back</Button>
        {idx < TABS.length - 1 && <Button variant={canEdit ? "secondary" : "primary"} onClick={() => setTab(TABS[idx + 1].key)}>Next</Button>}
        {canEdit && <Button variant="primary" onClick={() => void save()}>Save college</Button>}
      </>}>
      <Stepper steps={TABS.map((t) => t.label.replace(/^\d+\.\s*/, ""))} current={idx} onStep={(i) => setTab(TABS[i].key)} />
      {err && <p role="alert" className="mt-3" style={{ color: "var(--a-bad)" }}>{err}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {tab === "basics" && <>
          {txt("name", "College name *", { wide: true })}{txt("shortName", "Short name", { placeholder: "e.g. MAIT" })}
          {txt("slug", "Web address (slug)", { hint: edit.id ? "Changing this changes the page URL" : "Leave empty to create it from the name" })}
          {sel("category", "Category", CATS)}{sel("ownership", "Ownership", OWNERSHIP, { empty: "-" })}
          {txt("established", "Established (year)")}{txt("ipuCode", "IPU institution code", { hint: "Official GGSIPU code, if known" })}
          {txt("affiliation", "Affiliation / university", { wide: true })}
          <div className="sm:col-span-2"><FormRow label="Approvals (comma separated)" help="AICTE, NAAC A, BCI ...">{(id) => <input id={id} className="a-input" disabled={dis} value={(edit.approvals ?? []).join(", ")} onChange={(e) => set({ approvals: tags(e.target.value) })} />}</FormRow></div>
          <div className="sm:col-span-2"><FormRow label="About">{(id) => <textarea id={id} className="a-textarea" rows={4} disabled={dis} value={edit.about ?? ""} onChange={(e) => set({ about: e.target.value })} />}</FormRow></div>
          <div className="sm:col-span-2"><FormRow label="Highlights (one per line, short bullets)">{(id) => <textarea id={id} className="a-textarea" rows={4} disabled={dis} value={(edit.highlights ?? []).join("\n")} onChange={(e) => set({ highlights: lines(e.target.value) })} />}</FormRow></div>
        </>}
        {tab === "location" && <>
          <div className="sm:col-span-2"><FormRow label="Pincode" help="Type the 6-digit pincode and press Look up: state, city and area are filled in for you.">{(id) => (
            <div className="flex gap-2"><input id={id} className="a-input" inputMode="numeric" maxLength={6} disabled={dis} value={edit.pincode ?? ""} onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, "") })} />
              <button type="button" className="a-btn" disabled={dis || String(edit.pincode ?? "").length !== 6} onClick={() => void lookup()}>Look up</button></div>
          )}</FormRow>{lookupMsg && <p className="a-muted mt-1 text-[12.5px]">{lookupMsg}</p>}</div>
          {sel("stateId", "State", (geo.data?.states ?? []).map((s) => ({ value: s.id, label: s.name })), { empty: "Choose state", onChange: (v) => set({ stateId: v, cityId: "", areaId: "" }) })}
          {sel("cityId", "City / district", cities.map((c) => ({ value: c.id, label: c.name })), { empty: "Choose city", onChange: (v) => set({ cityId: v, areaId: "" }) })}
          {sel("areaId", "Area / locality", (geo.data?.areas ?? []).map((a) => ({ value: a.id, label: a.name })), { empty: edit.cityId ? "Choose area (optional)" : "Pick a city first" })}
          <p className="a-muted self-end text-[12.5px]">City or area missing? Add it under <a className="underline" href="/admin/locations" target="_blank" rel="noreferrer">Locations</a>, then come back.</p>
          {txt("address", "Full address", { wide: true })}
          <div className="sm:col-span-2"><FormRow label="Google Maps link" help="Paste a map link containing coordinates (…@28.59,77.04…); latitude and longitude fill automatically.">{(id) => <input id={id} className="a-input" disabled={dis} value={mapLink} onChange={(e) => applyMap(e.target.value)} placeholder="https://www.google.com/maps/..." />}</FormRow></div>
          <FormRow label="Latitude">{(id) => <input id={id} className="a-input" type="number" step="any" disabled={dis} value={edit.latitude ?? ""} onChange={(e) => set({ latitude: e.target.value === "" ? null : Number(e.target.value) })} />}</FormRow>
          <FormRow label="Longitude">{(id) => <input id={id} className="a-input" type="number" step="any" disabled={dis} value={edit.longitude ?? ""} onChange={(e) => set({ longitude: e.target.value === "" ? null : Number(e.target.value) })} />}</FormRow>
          {edit.latitude != null && edit.longitude != null && <a className="a-btn sm:col-span-2" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${edit.latitude},${edit.longitude}`}>Open on map</a>}
        </>}
        {tab === "programmes" && <div className="sm:col-span-2 flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <select className="a-select" style={{ width: "auto", maxWidth: "100%" }} aria-label="Add one programme from the catalog" disabled={dis} value="" onChange={(e) => {
              const c = co.data?.courses.find((x) => x.id === e.target.value);
              if (c && !progs.some((p) => p.courseId === c.id)) set({ programmes: [...progs, { courseId: c.id, name: c.name, dept: deptTitle(c.departmentId), level: c.level, duration: c.durationText ?? "", seats: "", feeRupees: "", active: true }] });
            }}>
              <option value="">+ Add a programme from the catalog...</option>
              {(co.data?.courses ?? []).filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{c.name} ({c.level})</option>)}
            </select>
            <button type="button" className="a-btn" disabled={dis} onClick={() => setBulk(true)}>Bulk add</button>
            <button type="button" className="a-btn" disabled={dis} onClick={() => set({ programmes: [...progs, { courseId: null, name: "", dept: "General", level: "UG", duration: "", seats: "", feeRupees: "", active: true }] })}>+ Custom programme</button>
          </div>
          {progs.length === 0 && <p className="a-muted">No programmes yet. Add from the catalog so students can filter by course.</p>}
          {progs.map((p, i) => (
            <div key={p.id ?? `n${i}`} className="a-card grid gap-2 p-3 sm:grid-cols-6">
              <div className="sm:col-span-3"><label className="a-label">Programme {p.courseId ? <span className="a-badge" data-tone="ok">linked</span> : <span className="a-badge">text only</span>}</label><input className="a-input" disabled={dis} value={p.name} onChange={(e) => setProg(i, { name: e.target.value })} /></div>
              <div><label className="a-label">Level</label><select className="a-select" disabled={dis} value={p.level} onChange={(e) => setProg(i, { level: e.target.value })}>{LEVELS.map((l) => <option key={l.value}>{l.value}</option>)}</select></div>
              <div><label className="a-label">Duration</label><input className="a-input" disabled={dis} value={p.duration ?? ""} onChange={(e) => setProg(i, { duration: e.target.value })} placeholder="4 years" /></div>
              <div><label className="a-label">Seats</label><input className="a-input" type="number" min={0} disabled={dis} value={p.seats ?? ""} onChange={(e) => setProg(i, { seats: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="a-label">Approx. fee per year (Rs)</label><input className="a-input" type="number" min={0} disabled={dis} value={p.feeRupees ?? (p.annualFeePaise != null ? Math.round(p.annualFeePaise / 100) : "")} onChange={(e) => setProg(i, { feeRupees: e.target.value })} /></div>
              <div className="sm:col-span-3"><label className="a-label">Fee source link</label><input className="a-input" type="url" disabled={dis} value={p.feeSourceUrl ?? ""} onChange={(e) => setProg(i, { feeSourceUrl: e.target.value })} /></div>
              <div className="flex items-end justify-end"><button type="button" className="a-btn a-btn-sm a-btn-danger" disabled={dis} onClick={() => { if (window.confirm(`Remove "${p.name || "this programme"}"?`)) set({ programmes: progs.filter((_, j) => j !== i) }); }}>Remove</button></div>
            </div>
          ))}
        </div>}
        {tab === "fees" && <>
          {txt("approxFeeText", "Approximate fee (text)", { wide: true, placeholder: "Rs 1.2 lakh per year (approx.)" })}
          {txt("approxFeeSourceUrl", "Fee source link *", { wide: true, type: "url", hint: "Official page where this fee is published. Fees without a source look unreliable." })}
          <div className="sm:col-span-2"><FormRow label="Entrance exams accepted">{() => (
            <MultiSelect disabled={dis} placeholder="Search exams..." options={(ex.data ?? []).map((e) => ({ value: e.id, label: e.name, hint: e.group ?? "" }))} value={(edit.exams ?? []).map((x: any) => x.examId)}
              onChange={(ids) => set({ exams: ids.map((id) => (edit.exams ?? []).find((x: any) => x.examId === id) ?? { examId: id }) })} />
          )}</FormRow></div>
        </>}
        {tab === "source" && <>
          {txt("website", "Official website", { wide: true, type: "url", placeholder: "https://" })}
          <div className="sm:col-span-2"><FormRow label="Other source links (one per line)" help="Official pages used to collect these details.">{(id) => <textarea id={id} className="a-textarea" rows={3} disabled={dis} value={(edit.sources ?? []).join("\n")} onChange={(e) => set({ sources: lines(e.target.value) })} />}</FormRow></div>
          <FormRow label="Details fetched / checked on">{(id) => <input id={id} className="a-input" type="date" disabled={dis} value={dateIn(edit.fetchedAt)} onChange={(e) => set({ fetchedAt: e.target.value || null })} />}</FormRow>
          <div className="self-end">{sw("verified", "Verified against the official source")}</div>
        </>}
        {tab === "contact" && <>{txt("contactPhone", "Phone")}{txt("contactEmail", "Email", { type: "email" })}</>}
        {tab === "visibility" && <>
          <div className="flex flex-col gap-3 sm:col-span-2">{sw("hidden", "Hidden from the website")}{sw("featured", "Featured on the home page")}</div>
          {txt("sortOrder", "Sort order (lower = earlier)", { type: "number" })}
          <div className="sm:col-span-2"><MediaPicker label="College logo" accept="image" folder="colleges" value={edit.logoUrl ?? (edit.logoKey ? `/api/files/${edit.logoKey}` : null)} disabled={dis}
            onChange={(a) => set({ logoKey: a?.key ?? null, logoMediaId: a?.id ?? null, logoUrl: a?.url ?? null })} /></div>
        </>}
      </div>
      {bulk && <BulkAdd courses={(co.data?.courses ?? []).filter((c) => c.active)} depts={co.data?.departments ?? []} have={progs.map((p) => p.courseId).filter(Boolean)} onClose={() => setBulk(false)}
        onAdd={(ids) => {
          const add = ids.map((id) => co.data!.courses.find((c) => c.id === id)).filter(Boolean).map((c: any) => ({ courseId: c.id, name: c.name, dept: deptTitle(c.departmentId), level: c.level, duration: c.durationText ?? "", seats: "", feeRupees: "", active: true }));
          set({ programmes: [...progs, ...add] }); setBulk(false);
        }} />}
      <ConfirmDialog open={confirmDel} danger title="Delete this college?" message="It disappears from the website. This cannot be undone." confirmLabel="Delete" onCancel={() => setConfirmDel(false)} onConfirm={() => { setConfirmDel(false); onDelete(edit.id); }} />
      <ConfirmDialog open={confirmClose} title="Discard changes?" message="You have unsaved changes to this college." confirmLabel="Discard" onCancel={() => setConfirmClose(false)} onConfirm={() => setEdit(null)} />
    </Drawer>
  );
}

function BulkAdd({ courses, depts, have, onClose, onAdd }: { courses: any[]; depts: any[]; have: string[]; onClose: () => void; onAdd: (ids: string[]) => void }) {
  const [dept, setDept] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const opts = courses.filter((c) => !have.includes(c.id) && (!dept || c.departmentId === dept)).map((c) => ({ value: c.id, label: c.name, hint: c.level }));
  return (
    <Modal open onClose={onClose} title="Add several programmes" footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button>
      <button type="button" className="a-btn" onClick={() => setIds(opts.map((o) => o.value))}>Select all shown</button>
      <button type="button" className="a-btn a-btn-primary" disabled={!ids.length} onClick={() => onAdd(ids)}>Add {ids.length}</button></>}>
      <div className="flex flex-col gap-3">
        <select className="a-select" aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{depts.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select>
        <MultiSelect options={opts} value={ids} onChange={setIds} placeholder="Search courses..." max={10} />
      </div>
    </Modal>
  );
}
