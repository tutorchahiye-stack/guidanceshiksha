import { serializeLd } from "@/lib/seo/jsonld";
import { SITES } from "@/lib/site";
import { getSeoConfig } from "@/server/content/seo-config";
import type { SiteKey } from "@/server/db/enums";

/** Which site a node belongs to: the first site origin that appears in its serialised form (all builders embed absolute URLs). */
function siteOf(nodes: unknown[]): SiteKey | null {
  const flat = JSON.stringify(nodes);
  for (const k of Object.keys(SITES) as SiteKey[]) if (flat.includes(`https://${SITES[k].domain}`)) return k;
  return null;
}
const LD_ALIAS: Record<string, string> = { EducationalOrganization: "Organization", NewsArticle: "Article", BlogPosting: "Article" };
const typesOf = (n: unknown): string[] => {
  const t = (n as Record<string, unknown> | null)?.["@type"];
  return Array.isArray(t) ? (t as string[]) : t ? [String(t)] : [];
};

/**
 * Renders one or more JSON-LD nodes. Null/undefined are skipped, so builders that return null are safe to pass.
 * Admin > SEO > Structured data can switch a schema type off per site; the type list is cached with the site settings tag.
 */
export async function JsonLd({ data }: { data: unknown }) {
  if (data === null || data === undefined) return null;
  let list = Array.isArray(data) ? data.filter(Boolean) : [data];
  const key = siteOf(list);
  if (key) {
    const off = (await getSeoConfig(key)).defaults.ldOff;
    if (off.length) list = list.filter((n) => !typesOf(n).some((t) => (off as string[]).includes(LD_ALIAS[t] ?? t)));
  }
  return (
    <>
      {list.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeLd(d) }} />
      ))}
    </>
  );
}
