"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { api, errMsg, useApi } from "@/components/admin/api";
import { CollegeEditor, blankCollege, type CollegeRow } from "@/components/admin/catalog/CollegeEditor";
import { useList } from "@/components/admin/useList";
import { Badge, Button, ConfirmDialog, CsvTools, DataTable, EmptyState, FilterBar, FilterSelect, PageHeader, SearchInput, useToast, type Column } from "@/components/admin/ui";

const CAT_LABEL: Record<string, string> = { ipu: "IPU affiliated", "ncr-private": "NCR private", deemed: "Deemed" };
const YES_NO = (a: string, b: string) => [{ value: "true", label: a }, { value: "false", label: b }];

export default function CollegesPage() {
  return <Guard feature="colleges"><Colleges /></Guard>;
}

function Colleges() {
  const { can } = useAdmin();
  const toast = useToast();
  const L = useList<any>("colleges", { sort: "name", dir: "asc" });
  const geo = useApi<{ cities: { id: string; name: string }[] }>("geo/options");
  const co = useApi<{ departments: { id: string; title: string }[] }>("courses/options");
  const ex = useApi<{ id: string; name: string }[]>("exams/options");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<CollegeRow | null>(null);
  const [delIds, setDelIds] = useState<string[] | null>(null);
  const canEdit = can("colleges", "edit");
  const cityOpts = useMemo(() => (geo.data?.cities ?? []).map((c) => ({ value: c.id, label: c.name })), [geo.data]);

  const open = async (c: any) => { try { setEdit((await api<CollegeRow>(`colleges/${c.id}`)).data); } catch (e) { toast(errMsg(e)); } };
  const patch = async (ids: string[], p: Record<string, boolean | string>, msg: string) => {
    try { await api("colleges/bulk", { body: { ids, action: "update", patch: p } }); toast(msg); setSel(new Set()); L.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const del = async (ids: string[]) => {
    try { await api("colleges/bulk", { body: { ids, action: "delete" } }); toast("Deleted"); setDelIds(null); setSel(new Set()); setEdit(null); L.reload(); } catch (e) { toast(errMsg(e)); }
  };

  const cols: Column<any>[] = [
    { key: "name", header: "College", primary: true, sortKey: "name", render: (c) => (<div><p className="font-semibold">{c.name}{c.verified && <span className="ml-1.5"><Badge tone="ok">Verified</Badge></span>}</p><p className="a-muted text-[12px]">{c.shortName ?? c.slug}{c.affiliation ? ` - ${c.affiliation}` : ""}</p></div>) },
    { key: "category", header: "Type", sortKey: "category", render: (c) => <Badge tone={c.category === "ipu" ? "accent" : "info"}>{CAT_LABEL[c.category] ?? c.category}</Badge> },
    { key: "city", header: "City", sortKey: "city", render: (c) => c.city ?? "-" },
    { key: "fee", header: "Approx. fee", render: (c) => c.approxFeeText ?? "-" },
    { key: "src", header: "Source", render: (c) => (c.website ? <Badge tone="ok">Official site</Badge> : <Badge tone="warn">Missing</Badge>) },
    { key: "status", header: "Status", render: (c) => (<div className="flex flex-wrap gap-1">{c.hidden && <Badge tone="neutral">Hidden</Badge>}{c.featured && <Badge tone="accent">Featured</Badge>}{!c.hidden && !c.featured && <Badge tone="ok">Live</Badge>}</div>) },
  ];
  const query = { q: L.q || undefined, sort: L.sort.key, order: L.sort.dir, ...L.filters };

  return (
    <>
      <PageHeader title="Colleges" subtitle={`Shared by all sites${L.meta ? ` - ${L.meta.total} colleges` : ""}`}
        actions={<>
          <CsvTools base="colleges" query={query} noun="colleges" canImport={can("colleges", "create")} canExport={can("colleges", "export")} onDone={L.reload} />
          {can("colleges", "create") && <Button variant="primary" icon="plus" onClick={() => setEdit(blankCollege())}>Add college</Button>}
        </>} />
      <FilterBar activeCount={Object.values(L.filters).filter(Boolean).length} onClear={() => { for (const k of Object.keys(L.filters)) L.setFilter(k, ""); L.setQ(""); }}>
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search name, city, pincode, affiliation, IPU code" />
        <FilterSelect label="Visible on" all="Visible on: any site" value={L.filters.visibleOn ?? ""} onChange={(v) => L.setFilter("visibleOn", v)} options={[{ value: "guidance", label: "Guidance" }, { value: "jee", label: "JEE" }, { value: "cuet", label: "CUET" }]} />
        <FilterSelect label="Category" all="All categories" value={L.filters.category ?? ""} onChange={(v) => L.setFilter("category", v)} options={Object.entries(CAT_LABEL).map(([value, label]) => ({ value, label }))} />
        <FilterSelect label="Ownership" all="Any ownership" value={L.filters.ownership ?? ""} onChange={(v) => L.setFilter("ownership", v)} options={["Private", "Government", "Deemed", "Aided"]} />
        <FilterSelect label="City" all="All cities" value={L.filters.cityId ?? ""} onChange={(v) => L.setFilter("cityId", v)} options={cityOpts} />
        <FilterSelect label="Department" all="All departments" value={L.filters.departmentId ?? ""} onChange={(v) => L.setFilter("departmentId", v)} options={(co.data?.departments ?? []).map((d) => ({ value: d.id, label: d.title }))} />
        <FilterSelect label="Exam" all="Any exam" value={L.filters.examId ?? ""} onChange={(v) => L.setFilter("examId", v)} options={(ex.data ?? []).map((e) => ({ value: e.id, label: e.name }))} />
        <FilterSelect label="Verified" all="Verified: any" value={L.filters.verified ?? ""} onChange={(v) => L.setFilter("verified", v)} options={YES_NO("Verified", "Not verified")} />
        <FilterSelect label="Visibility" all="Visibility: any" value={L.filters.hidden ?? ""} onChange={(v) => L.setFilter("hidden", v)} options={YES_NO("Hidden", "Visible")} />
        <FilterSelect label="Featured" all="Featured: any" value={L.filters.featured ?? ""} onChange={(v) => L.setFilter("featured", v)} options={YES_NO("Featured", "Not featured")} />
        <FilterSelect label="Source" all="Source: any" value={L.filters.noSource ?? ""} onChange={(v) => L.setFilter("noSource", v)} options={[{ value: "true", label: "Missing website / fee source" }]} />
      </FilterBar>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <DataTable caption="Colleges" rows={L.rows} columns={cols} getId={(c) => c.id} selectable={canEdit} selected={sel} onSelectedChange={setSel} onRowClick={(c) => void open(c)} server={L.server}
        bulk={<>{canEdit && <>
          <Button size="sm" onClick={() => void patch(Array.from(sel), { hidden: true }, "Hidden from site")}>Hide</Button>
          <Button size="sm" onClick={() => void patch(Array.from(sel), { hidden: false }, "Shown on site")}>Show</Button>
          <Button size="sm" onClick={() => void patch(Array.from(sel), { featured: true }, "Featured")}>Feature</Button>
          <Button size="sm" onClick={() => void patch(Array.from(sel), { featured: false }, "Unfeatured")}>Unfeature</Button>
          <Button size="sm" onClick={() => void patch(Array.from(sel), { verified: true }, "Marked verified")}>Mark verified</Button>
        </>}
        {can("colleges", "delete") && <Button size="sm" variant="danger" onClick={() => setDelIds(Array.from(sel))}>Delete</Button>}</>}
        rowActions={(c) => [{ label: "Edit", onClick: () => void open(c) }, { label: c.hidden ? "Show on site" : "Hide from site", hidden: !canEdit, onClick: () => void patch([c.id], { hidden: !c.hidden }, c.hidden ? "Shown on site" : "Hidden from site") }, { label: c.featured ? "Unfeature" : "Feature", hidden: !canEdit, onClick: () => void patch([c.id], { featured: !c.featured }, c.featured ? "Unfeatured" : "Featured") }, { label: "Delete", danger: true, hidden: !can("colleges", "delete"), onClick: () => setDelIds([c.id]) }]}
        empty={<EmptyState icon="college" title="No colleges found" hint="Clear the filters or add a college." action={can("colleges", "create") ? <Button variant="primary" icon="plus" onClick={() => setEdit(blankCollege())}>Add college</Button> : undefined} />} />
      <ConfirmDialog open={!!delIds} danger title={`Delete ${delIds?.length ?? 0} college(s)?`} message="They disappear from the website. This cannot be undone." confirmLabel="Delete" onCancel={() => setDelIds(null)} onConfirm={() => delIds && void del(delIds)} />
      <CollegeEditor edit={edit} setEdit={setEdit} canEdit={edit?.id ? canEdit : can("colleges", "create")} canDelete={can("colleges", "delete")} onSaved={() => { setEdit(null); L.reload(); }} onDelete={(id) => void del([id])} />
    </>
  );
}
