"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { Guard } from "@/components/admin/AdminProvider";
import { useApi } from "@/components/admin/api";
import { Badge, CrudScreen, PageHeader, Tabs, toOpts, type CrudCfg, type Opt } from "@/components/admin/ui";

type GeoOpts = { states: { id: string; name: string; code: string | null }[]; cities: { id: string; name: string; stateId: string; region: string }[] };
const TABS = [{ key: "states", label: "States" }, { key: "cities", label: "Cities / districts" }, { key: "areas", label: "Areas" }, { key: "pincodes", label: "Pincodes" }] as const;
type Tab = (typeof TABS)[number]["key"];
const REGIONS = [{ value: "delhi", label: "Delhi" }, { value: "ncr", label: "NCR" }, { value: "other", label: "Other" }];
const active = { key: "active", header: "Active", render: (r: any) => <Badge tone={r.active ? "ok" : "neutral"}>{r.active ? "Active" : "Hidden"}</Badge> };

export default function LocationsPage() {
  return <Guard feature="colleges"><Locations /></Guard>;
}

function Locations() {
  const [tab, setTab] = useState<Tab>("cities");
  const geo = useApi<GeoOpts>("geo/options");
  const stateOpts: Opt[] = useMemo(() => (geo.data?.states ?? []).map((s) => ({ value: s.id, label: s.name })), [geo.data]);
  const cityOpts: Opt[] = useMemo(() => (geo.data?.cities ?? []).map((c) => ({ value: c.id, label: c.name })), [geo.data]);
  const stateName = (id: string) => stateOpts.find((s) => s.value === id)?.label ?? "-";
  const cityName = (id: string) => cityOpts.find((s) => s.value === id)?.label ?? "-";

  const cfgs: Record<Tab, CrudCfg> = {
    states: {
      noun: "state", path: "geo/states", sort: "name", search: "Search state or code", subtitle: "States and union territories", hideHeader: true, bulk: [{ label: "Show", patch: { active: true } }, { label: "Hide", patch: { active: false } }],
      columns: [{ key: "name", header: "State", primary: true, sortKey: "name", render: (r) => <b>{r.name}</b> }, { key: "code", header: "Code", sortKey: "code", render: (r) => r.code ?? "-" }, { key: "kind", header: "Type", render: (r) => (r.kind === "ut" ? "Union territory" : "State") }, active],
      fields: [{ name: "name", label: "Name", req: true }, { name: "code", label: "Short code", hint: "e.g. DL, UP, HR" }, { name: "kind", label: "Type", type: "select", req: true, options: [{ value: "state", label: "State" }, { value: "ut", label: "Union territory" }] }, { name: "active", label: "Show in website dropdowns", type: "checkbox" }],
      blank: () => ({ name: "", code: "", kind: "state", active: true }),
      filters: [{ key: "kind", label: "Type", all: "All types", options: [{ value: "state", label: "States" }, { value: "ut", label: "Union territories" }] }],
    },
    cities: {
      noun: "city", path: "geo/cities", sort: "name", search: "Search city or district", subtitle: "Cities and districts (the Location filter on the site)", hideHeader: true, bulk: [{ label: "Show", patch: { active: true } }, { label: "Hide", patch: { active: false } }, { label: "Set region: Delhi", patch: { region: "delhi" } }, { label: "Set region: NCR", patch: { region: "ncr" } }],
      columns: [{ key: "name", header: "City / district", primary: true, sortKey: "name", render: (r) => <b>{r.name}</b> }, { key: "state", header: "State", render: (r) => stateName(r.stateId) }, { key: "region", header: "Region", sortKey: "region", render: (r) => <Badge tone={r.region === "other" ? "neutral" : "accent"}>{r.region}</Badge> }, active],
      fields: [
        { name: "stateId", label: "State", type: "select", req: true, options: stateOpts }, { name: "name", label: "City or district name", req: true },
        { name: "kind", label: "Kind", type: "select", req: true, options: [{ value: "district", label: "District" }, { value: "city", label: "City" }] }, { name: "region", label: "Region", type: "select", req: true, options: REGIONS, hint: "Delhi / NCR groups the filters on the site" },
        { name: "aliases", label: "Other spellings (comma separated)", type: "tags", wide: true, hint: "e.g. Gurgaon, Gurugram" }, { name: "active", label: "Show in website dropdowns", type: "checkbox" },
      ],
      blank: () => ({ stateId: "", name: "", kind: "city", region: "ncr", aliases: [], active: true }),
      filters: [{ key: "stateId", label: "State", all: "All states", options: stateOpts }, { key: "region", label: "Region", all: "All regions", options: REGIONS }],
    },
    areas: {
      noun: "area", path: "geo/areas", sort: "name", search: "Search area / locality", subtitle: "Localities inside a city (Dwarka, Rohini, Sector 62 ...)", hideHeader: true, bulk: [{ label: "Show", patch: { active: true } }, { label: "Hide", patch: { active: false } }],
      columns: [{ key: "name", header: "Area", primary: true, sortKey: "name", render: (r) => <b>{r.name}</b> }, { key: "city", header: "City / district", render: (r) => cityName(r.cityId) }, active],
      fields: [{ name: "cityId", label: "City / district", type: "select", req: true, options: cityOpts }, { name: "name", label: "Area name", req: true }, { name: "active", label: "Show in website dropdowns", type: "checkbox" }],
      blank: () => ({ cityId: "", name: "", active: true }),
      filters: [{ key: "cityId", label: "City", all: "All cities", options: cityOpts }],
    },
    pincodes: {
      noun: "pincode", path: "geo/pincodes", sort: "pincode", search: "Search pincode, post office or district", subtitle: "India Post pincodes", hideHeader: true, confirmDelete: "Delete the selected pincode(s)? Colleges keep their saved pincode text.",
      columns: [{ key: "pincode", header: "Pincode", primary: true, sortKey: "pincode", render: (r) => <b>{r.pincode}</b> }, { key: "office", header: "Post office", sortKey: "officeName", render: (r) => r.officeName }, { key: "city", header: "City / district", render: (r) => (r.cityId ? cityName(r.cityId) : r.district ?? "-") }, { key: "state", header: "State", render: (r) => stateName(r.stateId) }, active],
      fields: [
        { name: "pincode", label: "Pincode (6 digits)", req: true }, { name: "officeName", label: "Post office name", req: true },
        { name: "stateId", label: "State", type: "select", req: true, options: stateOpts }, { name: "cityId", label: "City / district", type: "select", options: cityOpts },
        { name: "district", label: "District (as published)" }, { name: "officeType", label: "Office type", placeholder: "S.O / B.O / H.O" }, { name: "active", label: "Active", type: "checkbox" },
      ],
      blank: () => ({ pincode: "", officeName: "", stateId: "", cityId: "", district: "", officeType: "", active: true }),
      filters: [{ key: "stateId", label: "State", all: "All states", options: stateOpts }, { key: "cityId", label: "City", all: "All cities", options: cityOpts }],
    },
  };

  return (
    <>
      <PageHeader title="Locations" subtitle="States, cities, areas and pincodes used by college pages, filters and forms. Add a new city or area here and it appears in every dropdown." />
      <Tabs label="Location type" tabs={TABS.map((t) => ({ key: t.key, label: t.label }))} value={tab} onChange={setTab} />
      <div className="mt-3">{geo.data ? <CrudScreen key={tab} cfg={cfgs[tab]} /> : <p className="a-muted">Loading...</p>}</div>
    </>
  );
}
void toOpts;
