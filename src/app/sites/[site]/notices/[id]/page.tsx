import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/layout/PageHero";
import NoticeAside from "@/components/pages/NoticeAside";
import { getSiteByKey } from "@/lib/site";
import { getNotices } from "@/server/content/notices";
import { noticeKey } from "@/components/pages/noticeKey";
import { JsonLd, breadcrumbLd, crumbs, fmtDate, pageMetadata } from "@/components/pages/meta";
import "@/styles/colleges.css";
import "@/styles/pages.css";

/** ISR on demand: ids are derived from the notice url + title, so live-fetched IPU/NTA items get a page the first time they are opened. */
export const revalidate = 900;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ site: string; id: string }> };

async function find(siteKey: string, id: string) {
  const site = getSiteByKey(siteKey);
  const all = await getNotices(site.key);
  const n = all.find((x) => noticeKey(x) === id);
  return { site, all, n };
}

export async function generateMetadata({ params }: Params) {
  const { site, id } = await params;
  const { n } = await find(site, id);
  if (!n) return { robots: { index: false, follow: true } };
  return pageMetadata(site, `/notices/${id}`, n.title, n.summary ?? `${n.source} notice dated ${fmtDate(n.date)}: ${n.title}`);
}

export default async function NoticeDetail({ params }: Params) {
  const { site: siteKey, id } = await params;
  const { site, all, n } = await find(siteKey, id);
  if (!n) notFound();
  const ext = /^https?:\/\//i.test(n.url);
  const related = all.filter((x) => x !== n && (x.source === n.source || x.category === n.category)).slice(0, 6);
  const paras = (n.summary ?? "").split(/\n{1,}/).map((t) => t.trim()).filter(Boolean);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "Notices", path: "/notices" }, { name: n.title, path: `/notices/${id}` }])} />
      <PageHero title={n.title} crumbs={crumbs({ label: "Notices", href: "/notices" }, { label: "Notice" })} />
      <div className="pw">
        <div className="nd">
          <div>
            <article className="nd-card">
              <div className="nd-meta">
                <span className={`nb-s${n.source === "IPU" ? " ipu" : n.source === "NTA" ? " nta" : ""}`}>{n.source}</span>
                <span className="nb-c">{n.category}</span>
                <time dateTime={n.date}>{fmtDate(n.date)}</time>
              </div>
              <div className="nd-body">
                {paras.length > 0 ? paras.map((t) => <p key={t}>{t}</p>) : <p>This is an official {n.source} notice. Open the official document for the full text, dates and instructions, and confirm the details on the issuing body&apos;s website before you act on it.</p>}
              </div>
              <div className="nd-acts">
                <a href={n.url} className="btn" {...(ext ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>Official document{ext && <span className="sr-only"> (opens in a new tab)</span>}</a>
                <Link href="/notices" className="btn ghost">All notices</Link>
              </div>
            </article>
            {related.length > 0 && (
              <section className="nd-card" style={{ marginTop: 16 }} aria-labelledby="nd-rel">
                <h2 id="nd-rel">Related notices</h2>
                <ul className="nd-rel">
                  {related.map((r) => <li key={`${r.id}-${r.url}`}><Link href={`/notices/${noticeKey(r)}`}>{r.title}<small>{fmtDate(r.date)} · {r.source}</small></Link></li>)}
                </ul>
              </section>
            )}
          </div>
          <div className="nd-aside"><NoticeAside site={site} source={`Notice Enquiry: ${id}`} /></div>
        </div>
      </div>
    </>
  );
}
