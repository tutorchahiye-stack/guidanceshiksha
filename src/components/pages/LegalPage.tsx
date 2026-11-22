import Link from "next/link";
import PageHero from "@/components/layout/PageHero";
import { getSiteByKey } from "@/lib/site";
import { getLegal, type LegalKind } from "@/data/legal";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "./meta";

export async function legalMetadata(siteKey: string, kind: LegalKind) {
  const site = getSiteByKey(siteKey);
  const doc = getLegal(site, kind);
  return pageMetadata(siteKey, `/${kind}`, doc.title, doc.description);
}

const OTHERS: { kind: LegalKind; label: string }[] = [
  { kind: "privacy-policy", label: "Privacy Policy" },
  { kind: "terms-and-conditions", label: "Terms and Conditions" },
  { kind: "refund-policy", label: "Refund Policy" },
  { kind: "disclaimer", label: "Disclaimer" },
];

export default function LegalPage({ kind, siteKey }: { kind: LegalKind; siteKey: string }) {
  const site = getSiteByKey(siteKey);
  const doc = getLegal(site, kind);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: doc.title, path: `/${kind}` }])} />
      <PageHero title={doc.title} subtitle={`Last updated: ${doc.updated}`} crumbs={crumbs({ label: doc.title })} />
      <div className={`${ui.section} grid gap-10 lg:grid-cols-[1fr_16rem]`}>
        <article className="min-w-0 max-w-3xl">
          {doc.sections.map((s, i) => (
            <section key={s.h} className="mb-8">
              <h2 className={ui.h2}>{i + 1}. {s.h}</h2>
              <div className={`mt-3 ${ui.prose}`}>
                {s.p?.map((t, j) => <p key={j}>{t}</p>)}
                {s.list && (
                  <ul className="list-disc space-y-1 pl-5">
                    {s.list.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </article>
        <aside aria-label="Other policies" className="lg:sticky lg:top-24 lg:self-start">
          <div className={ui.card}>
            <h2 className={ui.h3}>Legal</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {OTHERS.filter((o) => o.kind !== kind).map((o) => (
                <li key={o.kind}><Link className="text-slate-700 underline-offset-2 hover:text-[var(--accent,#E0243A)] hover:underline" href={`/${o.kind}`}>{o.label}</Link></li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
