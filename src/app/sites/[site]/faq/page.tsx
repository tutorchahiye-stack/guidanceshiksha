import Link from "next/link";
import { getSiteByKey, type SiteParams } from "@/lib/site";
import { getFaqCategories, getFaqs } from "@/server/content/site-content";
import PageShell from "@/components/pages/PageShell";
import FaqExplorer from "@/components/pages/FaqExplorer";
import { JsonLd, breadcrumbLd, crumbs, pageMetadata } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

export const generateMetadata = async ({ params }: SiteParams) =>
  pageMetadata((await params).site, "/faq", "Frequently Asked Questions", "Answers about admission, registration, documents, fees, refunds and colleges.");

export default async function FaqPage({ params }: SiteParams) {
  const site = getSiteByKey((await params).site);
  const [faqs, categories] = await Promise.all([getFaqs(site.key), getFaqCategories(site.key)]);
  return (
    <>
      <JsonLd data={breadcrumbLd(site, [{ name: "FAQs", path: "/faq" }])} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <PageShell title="Frequently Asked Questions" subtitle="Quick answers. Search or pick a category." crumbs={crumbs({ label: "FAQs" })} narrow>
        <FaqExplorer items={faqs} categories={categories} />
        <p className="mt-8 text-sm text-slate-600">
          Still have a question? <Link className="font-semibold text-[var(--navy,#0B2559)] underline" href="/contact">Contact us</Link>.
        </p>
      </PageShell>
    </>
  );
}
