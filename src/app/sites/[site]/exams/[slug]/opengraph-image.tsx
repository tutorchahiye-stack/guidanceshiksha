import { getLiveSiteByKey } from "@/lib/content";
import { renderOg } from "@/lib/seo/brand";
import { getExam } from "@/server/content/directory";

export const runtime = "nodejs";
export const alt = "Entrance exam";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Per-exam share card: exam name, conducting body, level and mode. No dates (they change every year). */
export default async function Image({ params }: { params: Promise<{ site: string; slug: string }> }) {
  const { slug } = await params;
  const [site, e] = await Promise.all([getLiveSiteByKey((await params).site), getExam(slug)]);
  if (!e) return renderOg(site);
  return renderOg(site, { kicker: "Entrance exam guide", title: `${e.name}: Eligibility, Pattern & Documents`, subtitle: e.full, facts: [e.body, e.level, e.mode] });
}
