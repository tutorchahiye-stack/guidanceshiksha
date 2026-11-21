import { serializeLd } from "@/lib/seo/jsonld";

/** Renders one or more JSON-LD nodes. Null/undefined are skipped, so builders that return null are safe to pass. */
export function JsonLd({ data }: { data: unknown }) {
  if (data === null || data === undefined) return null;
  const list = Array.isArray(data) ? data.filter(Boolean) : [data];
  return (
    <>
      {list.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeLd(d) }} />
      ))}
    </>
  );
}
