import Link from "next/link";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import PageShell from "@/components/pages/PageShell";
import AdmissionNav from "@/components/pages/AdmissionNav";
import CtaBand from "@/components/pages/CtaBand";
import Bullets from "@/components/pages/Bullets";
import { getFeeRows } from "@/data/fees";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/admission/fee-structure", "Fee Structure", "Registration, counselling and college fees explained, with refund information.");

export default async function FeePage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const rows = getFeeRows(site.key);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Admission", path: "/admission" }, { name: "Fee Structure", path: "/admission/fee-structure" }])} />
      <PageShell
        title="Fee Structure"
        subtitle="What you may need to pay, and where to confirm the exact amount."
        crumbs={crumbs({ label: "Admission", href: "/admission" }, { label: "Fee Structure" })}
        actions={[{ label: "Register Now", href: "/registration", variant: "yel" }, { label: "Enquire Now", href: "/contact", variant: "out" }]}
      >
        <AdmissionNav />
        <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Fee overview</caption>
            <thead className="bg-slate-50 text-slate-600"><tr><th scope="col" className="px-4 py-3">Item</th><th scope="col" className="px-4 py-3">Amount</th><th scope="col" className="px-4 py-3">Notes</th></tr></thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => (
                <tr key={r.item}>
                  <th scope="row" className="px-4 py-3 font-medium text-slate-800">{r.item}</th>
                  <td className="px-4 py-3 font-semibold text-[var(--navy,#0B2559)]">{r.amount}</td>
                  <td className="px-4 py-3 text-slate-600">{r.note}{r.href && <> <Link href={r.href} className="font-semibold text-[var(--accent,#E0243A)] underline">View</Link></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="grid gap-3 md:hidden">
          {rows.map((r) => (
            <li key={r.item} className={ui.card}>
              <h2 className="text-base font-semibold text-[var(--navy,#0B2559)]">{r.item}</h2>
              <p className="mt-1 text-lg font-bold text-[var(--accent,#E0243A)]">{r.amount}</p>
              <p className="mt-1 text-sm text-slate-600">{r.note}</p>
              {r.href && <Link href={r.href} className="mt-2 inline-block text-sm font-semibold text-[var(--navy,#0B2559)] underline">View</Link>}
            </li>
          ))}
        </ul>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className={ui.card}>
            <h2 className={ui.h3}>College fees</h2>
            <p className="mt-2 text-sm text-slate-600">College fees vary by college, course, category and year. Approximate fees with their source are listed on the <Link className="font-semibold underline" href="/colleges">Colleges page</Link>; treat them as a guide and ask the college for the complete fee for all years in writing.</p>
          </div>
          <div className={ui.card}>
            <h2 className={ui.h3}>Refunds</h2>
            <p className="mt-2 text-sm text-slate-600">Refunds, if any, follow our <Link className="font-semibold underline" href="/refund-policy">Refund Policy</Link>. Please read it before you pay. College fee refunds follow the university or college rules.</p>
          </div>
        </div>
        <h2 className={`${ui.h2} mt-10 mb-3`}>Before you pay</h2>
        <Bullets items={["Check the amount on the payment page. It is the final figure.", "Pay only through the official payment gateway on this website.", "Save the receipt and transaction reference.", "If money is debited but you see no confirmation, do not pay again; contact us with the transaction reference."]} />
        <CtaBand />
      </PageShell>
    </>
  );
}
