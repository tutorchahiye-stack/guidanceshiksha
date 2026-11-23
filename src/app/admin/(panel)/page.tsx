"use client";
import Link from "next/link";
import { useAdmin } from "@/components/admin/AdminProvider";
import { LeadBadge, SiteBadge } from "@/components/admin/badges";
import { useApi } from "@/components/admin/api";
import { QuickUpdates } from "@/components/admin/quick/QuickUpdates";
import { BarList, Funnel, LineChart, PageHeader, Skeleton, StatCard, fmtDateTime, inrPaise, label as titleCase } from "@/components/admin/ui";

type Item = { label: string; value: number };
type Dash = {
  dates: string[]; visible: { leads: boolean; students: boolean; applications: boolean; payments: boolean };
  leads?: { value: number; prev: number; today: number; last7: number; converted: number; byStatus: Record<string, number> };
  signups?: { value: number; prev: number };
  applications?: { value: number; recent: number; byStatus: Record<string, number> };
  payments?: { paise: number; count: number; prevPaise: number; recent: { id: string; siteKey: string | null; amountPaise: number; receiptNo: string | null; paidAt: string | null }[] };
  trend?: { leads?: number[]; signups?: number[] };
  funnel: Record<string, { stage: string; count: number }[]>;
  sources?: Item[]; utm?: Item[]; campaigns?: Item[]; leadsBySite?: Item[]; topCourses?: Item[]; topCities?: Item[];
  latestLeads?: { id: string; siteKey: string | null; name: string; course: string | null; city: string | null; source: string; status: string; createdAt: string }[];
  conversion: { leadToRegistration: number | null; registrationToPaid: number | null };
};

const delta = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : undefined);
const n = (v: number) => v.toLocaleString("en-IN");

export default function DashboardPage() {
  const { site, siteParam, can, siteName } = useAdmin();
  const { data: d, loading, error } = useApi<Dash>("dashboard", { site: siteParam });
  const scope = site === "all" ? "all sites" : siteName(site);
  const none = <p className="a-muted">No data in the last 30 days.</p>;
  const statusItems = d?.leads ? Object.entries(d.leads.byStatus).map(([k, v]) => ({ label: titleCase(k), value: v })).sort((x, y) => y.value - x.value) : [];
  const siteItems = (d?.leadsBySite ?? []).map((x) => ({ label: siteName(x.label), value: x.value }));
  const convPct = d?.leads && d.leads.value ? Math.round((d.leads.converted / d.leads.value) * 100) : 0;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Last 30 days - ${scope}. Change the site in the top bar.`} />
      {error && <p role="alert" style={{ color: "var(--a-bad)" }}>{error}</p>}
      {loading && !d && <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} className="a-card p-4"><Skeleton h={12} w="50%" /><div className="mt-3"><Skeleton h={26} w="70%" /></div></div>)}</div>}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {d.leads && <StatCard label="Leads today" value={n(d.leads.today)} icon="leads" hint="new enquiries" />}
            {d.leads && <StatCard label="Leads - 7 days" value={n(d.leads.last7)} icon="leads" hint="last 7 days" />}
            {d.leads && <StatCard label="Leads - 30 days" value={n(d.leads.value)} delta={delta(d.leads.value, d.leads.prev)} icon="leads" hint="vs prev 30d" />}
            {d.leads && <StatCard label="Lead conversion" value={`${convPct}%`} icon="dashboard" hint={`${n(d.leads.converted)} converted`} />}
            {d.applications && <StatCard label="Applications" value={n(d.applications.value)} icon="apps" hint={`${n(d.applications.recent)} started in 30d`} />}
            {d.applications && <StatCard label="Admitted" value={n(d.applications.byStatus.admitted ?? 0)} icon="apps" hint={`${n(d.applications.byStatus.docs_pending ?? 0)} docs pending`} />}
            {d.payments && <StatCard label="Revenue - 30 days" value={inrPaise(d.payments.paise)} delta={delta(d.payments.paise, d.payments.prevPaise)} icon="pay" hint={`${d.payments.count} payments`} />}
            {d.signups && <StatCard label="Students" value={n(d.signups.value)} delta={delta(d.signups.value, d.signups.prev)} icon="students" hint="new in 30d" />}
          </div>

          <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
            {d.trend && (
              <section className="a-card min-w-0 p-4 lg:col-span-2" aria-label="Leads over time">
                <h2 className="a-h2 mb-3">Leads over time (30 days)</h2>
                <LineChart labels={d.dates.map((x) => x.slice(5))} series={[
                  ...(d.trend.leads ? [{ name: "Leads", color: "#4f46e5", data: d.trend.leads }] : []),
                  ...(d.trend.signups ? [{ name: "Students", color: "#0d9488", data: d.trend.signups }] : []),
                ]} />
              </section>
            )}
            {d.leads && (
              <section className="a-card min-w-0 p-4" aria-label="Leads by site and status">
                {site === "all" && (
                  <>
                    <h2 className="a-h2 mb-3">Leads by site</h2>
                    {siteItems.length ? <BarList items={siteItems} /> : none}
                  </>
                )}
                <h2 className={`a-h2 mb-3 ${site === "all" ? "mt-5" : ""}`}>Leads by status</h2>
                {statusItems.length ? <BarList items={statusItems} color="var(--a-info)" /> : none}
              </section>
            )}
          </div>

          {d.leads && (
            <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
              <section className="a-card min-w-0 p-4" aria-label="Leads by source">
                <h2 className="a-h2 mb-3">By source</h2>
                {d.sources && d.sources.length ? <BarList items={d.sources.map((x) => ({ ...x, label: titleCase(x.label) }))} /> : none}
                {d.utm && d.utm.some((u) => u.label !== "(none)") && (
                  <>
                    <h3 className="a-h2 mb-2 mt-4">UTM source</h3>
                    <BarList items={d.utm} color="var(--a-info)" />
                  </>
                )}
                {d.campaigns && d.campaigns.length > 0 && (
                  <>
                    <h3 className="a-h2 mb-2 mt-4">Campaigns</h3>
                    <BarList items={d.campaigns} color="var(--a-ok)" />
                  </>
                )}
              </section>
              <section className="a-card min-w-0 p-4" aria-label="Top courses">
                <h2 className="a-h2 mb-3">Top 5 courses</h2>
                {d.topCourses && d.topCourses.length ? <BarList items={d.topCourses} color="var(--a-ok)" /> : none}
              </section>
              <section className="a-card min-w-0 p-4" aria-label="Top cities">
                <h2 className="a-h2 mb-3">Top 5 cities</h2>
                {d.topCities && d.topCities.length ? <BarList items={d.topCities} color="var(--a-warn)" /> : none}
              </section>
            </div>
          )}

          {Object.keys(d.funnel).length > 0 && (
            <section className="mt-4" aria-label="Applications funnel">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="a-h2">Applications funnel {site === "all" && "per site"}</h2>
                {d.conversion.leadToRegistration !== null && <span className="a-muted text-[12.5px]">Leads to students: {d.conversion.leadToRegistration}%{d.conversion.registrationToPaid !== null ? ` - students to paid: ${d.conversion.registrationToPaid}%` : ""}</span>}
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {Object.entries(d.funnel).map(([k, stages]) => (
                  <div key={k} className="a-card min-w-0 p-4">
                    <div className="mb-3 flex items-center justify-between"><span className="font-semibold">{siteName(k)}</span><SiteBadge site={k} /></div>
                    <Funnel stages={stages} />
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
            {can("leads") && d.latestLeads && (
              <section className="a-card min-w-0" aria-label="Recent leads">
                <div className="flex items-center justify-between p-4 pb-2">
                  <h2 className="a-h2">Recent leads</h2>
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
            {d.payments && (
              <section className="a-card min-w-0" aria-label="Recent payments">
                <div className="flex items-center justify-between p-4 pb-2">
                  <h2 className="a-h2">Recent payments</h2>
                  <Link href="/admin/payments" className="a-btn a-btn-sm">View all</Link>
                </div>
                {d.payments.recent.length === 0 && <p className="a-muted px-4 pb-4">No payments yet.</p>}
                <ul className="m-0 list-none p-0">
                  {d.payments.recent.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-4 py-2.5" style={{ borderColor: "var(--a-border)" }}>
                      <div className="min-w-0 flex-1 basis-32">
                        <p className="font-semibold">{inrPaise(p.amountPaise)}</p>
                        <p className="a-muted truncate text-[12.5px]">{p.receiptNo ?? "No receipt"}</p>
                      </div>
                      <SiteBadge site={p.siteKey} />
                      <span className="a-muted text-[12px]">{p.paidAt ? fmtDateTime(p.paidAt) : ""}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </>
      )}

      <div className="mt-6">
        <h2 className="a-h2 mb-2">Quick updates</h2>
        <QuickUpdates />
      </div>
    </>
  );
}
