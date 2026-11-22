import { getSiteByKey, type SiteParams } from "@/lib/site";
import type { FileType } from "@/data/downloads";
import { getDownloads } from "@/server/content/site-content";
import DownloadAction from "@/components/pages/DownloadAction";
import PageShell from "@/components/pages/PageShell";
import CtaBand from "@/components/pages/CtaBand";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata, ui } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/downloads", "Downloads", "Prospectus, admission guide, fee sheet and other downloads.");

const TYPE_STYLE: Record<FileType, string> = {
  pdf: "bg-red-100 text-red-700",
  doc: "bg-blue-100 text-blue-700",
  xls: "bg-emerald-100 text-emerald-700",
  zip: "bg-amber-100 text-amber-700",
};

function FileIcon({ type }: { type: FileType }) {
  return (
    <span aria-hidden className={`relative flex h-14 w-12 shrink-0 items-end justify-center rounded-md pb-1.5 text-[11px] font-bold uppercase ${TYPE_STYLE[type]}`}>
      <svg viewBox="0 0 24 24" className="absolute left-1/2 top-1.5 h-5 w-5 -translate-x-1/2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
      {type}
    </span>
  );
}

export default async function DownloadsPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const items = await getDownloads(site.key);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Downloads", path: "/downloads" }])} />
      <PageShell title="Downloads" subtitle="Brochures, guides and fee sheets. Files are added as soon as they are published." crumbs={crumbs({ label: "Downloads" })}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((d) => {
            const ready = d.ready;
            return (
              <li key={d.id} className={`${ui.card} flex min-w-0 gap-4`}>
                <FileIcon type={d.type} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[var(--navy,#0B2559)]">{d.title}</h2>
                    {!ready && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Coming soon</span>}
                  </div>
                  <p className="mt-1 flex-1 text-sm text-slate-600">{d.desc}</p>
                  <DownloadAction slug={d.id} title={d.title} ready={d.ready} href={d.href} size={d.size} leadGated={d.leadGated} viaRequest={d.viaRequest} />
                </div>
              </li>
            );
          })}
        </ul>
        <CtaBand title="Need something specific?" text="Ask our team and we will share the document directly." />
      </PageShell>
    </>
  );
}
