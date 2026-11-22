"use client";
import Link from "next/link";
import { useAdmin } from "@/components/admin/AdminProvider";
import { LeadBadge, SiteBadge } from "@/components/admin/badges";
import { useApi } from "@/components/admin/api";
import { QuickUpdates } from "@/components/admin/quick/QuickUpdates";
import { BarList, Funnel, LineChart, PageHeader, Skeleton, StatCard, fmtDateTime, inrPaise } from "@/components/admin/ui";

type Dash = {
  dates: string[]; visible: { leads: boolean; students: boolean; applications: boolean; payments: boolean };
  leads?: { value: number; prev: number; today: number; byStatus: Record<string, number> };
  signups?: { value: number; prev: number };
  applications?: { value: number; recent: number; byStatus: Record<string, number> };
  payments?: { paise: number; count: number; prevPaise: number };
  trend?: { leads?: number[]; signups?: number[] };
  funnel: Record<string, { stage: string; count: number }[]>;
  sources?: { label: string; value: number }[]; utm?: { label: string; value: number }[]; campaigns?: { label: string; value: number }[];
  latestLeads?: { id: string; siteKey: string | null; name: string; course: string | null; city: string | null; source: string; status: string; createdAt: string }[];
  conversion: { leadToRegistration: number | null; registrationToPaid: number | null };
};

const delta = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : undefined);

export default function DashboardPage() {
  const { site, siteParam, can, siteName } = useAdmin();
  const { data: d, loading, error } = useApi<Dash>("dashboard", { site: siteParam });
  const label = site === "all" ? "all sites" : siteName(site);

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Last 30 days - ${label}`} />
      <QuickUpdates />
      {error && <p role="alert" style={{ color: "var(--a-bad)" }}>{error}</p>}
      {loading && !d && <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="a-card p-4"><Skeleton h={12} w="50%" /><div className="mt-3"><Skeleton h={26} w="70%" /></div></div>)}</div>}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {d.signups && <StatCard label="Sign-ups" value={d.signups.value.toLocaleString("en-IN")} delta={delta(d.signups.value, d.signups.prev)} icon="students" hint="vs prev 30d" />}
            {d.leads && <StatCard label="Enquiries" value={d.leads.value.toLocaleString("en-IN")} delta={delta(d.leads.value, d.leads.prev)} icon="leads" hint={`${d.leads.today} new today`} />}
            {d.applications && <StatCard label="Applications" value={d.applications.value.toLocaleString("en-IN")} icon="apps" hint={`${d.applications.recent} started in 30d`} />}
            {d.applications && <StatCard label="Admitted" value={(d.applications.byStatus.admitted ?? 0).toLocaleString("en-IN")} icon="apps" hint={`${d.applications.byStatus.docs_pending ?? 0} docs pending`} />}
            {d.payments && <div className="col-span-2 lg:col-span-1"><StatCard label="Payments" value={inrPaise(d.payments.paise)} delta={delta(d.payments.paise, d.payments.prevPaise)} icon="pay" hint={`${d.payments.count} successful`} /></div>}
          </div>

          <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
            {d.trend && (
              <section className="a-card min-w-0 p-4 lg:col-span-2" aria-label="Trend">
                <h2 className="a-h2 mb-3">Sign-ups and leads trend</h2>
                <LineChart labels={d.dates.map((x) => x.slice(5))} series={[
                  ...(d.trend.signups ? [{ name: "Sign-ups", color: "#4f46e5", data: d.trend.signups }] : []),
                  ...(d.trend.leads ? [{ name: "Leads", color: "#0d9488", data: d.trend.leads }] : []),
                ]} />
              </section>
            )}
            {d.sources && (
              <section className="a-card p-4" aria-label="Top sources">
                <h2 className="a-h2 mb-3">Top sources</h2>
                {d.sources.length === 0 ? <p className="a-muted">No leads in the last 30 days.</p> : <BarList items={d.sources} />}
                {d.utm && d.utm.some((u) => u.label !== "(none)") && (<>
                  <h3 className="a-h2 mb-2 mt-4">UTM source</h3>
                  <BarList items={d.utm} color="var(--a-info)" />
                </>)}
                {d.campaigns && d.campaigns.length > 0 && (<>
                  <h3 className="a-h2 mb-2 mt-4">Campaigns</h3>
                  <BarList items={d.campaigns} color="var(--a-ok)" />
                </>)}
              </section>
            )}
          </div>

          {Object.keys(d.funnel).length > 0 && (
            <section className="mt-4" aria-label="Conversion funnel">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="a-h2">Conversion funnel {site === "all" && "per site"}</h2>
                {d.conversion.leadToRegistration !== null && <span className="a-muted text-[12.5px]">Leads to registrations: {d.conversion.leadToRegistration}%{d.conversion.registrationToPaid !== null ? ` - registrations to paid: ${d.conversion.registrationToPaid}%` : ""}</span>}
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {Object.entries(d.funnel).map(([k, stages]) => (
                  <div key={k} className="a-card p-4">
                    <div className="mb-3 flex items-center justify-between"><span className="font-semibold">{siteName(k)}</span><SiteBadge site={k} /></div>
                    <Funnel stages={stages} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {can("leads") && d.latestLeads && (
            <section className="a-card mt-4" aria-label="Latest leads">
              <div className="flex items-center justify-between p-4 pb-2">
                <h2 className="a-h2">Latest leads</h2>
                <Link href="/admin/leads" className="a-btn a-btn-sm">View all</Link>
              </div>
              {d.latestLeads.length === 0 && <p className="a-muted px-4 pb-4">No leads yet.</p>}
              <ul className="m-0 list-none p-0">
                {d.latestLeads.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-4 py-2.5" style={{ borderColor: "var(--a-border)" }}>
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="truncate font-semibold">{l.name}</p>
                      <p className="a-muted truncate text-[12.5px]">{[l.course, l.city, l.source].filter(Boolean).join(" - ")}</p>
                    </div>
                    <SiteBadge site={l.siteKey} />
                    <LeadBadge s={l.status} />
                    <span className="a-muted text-[12px]">{fmtDateTime(l.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
