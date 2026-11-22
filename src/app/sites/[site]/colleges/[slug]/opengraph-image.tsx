import { getLiveSiteByKey } from "@/lib/content";
import { renderOg } from "@/lib/seo/brand";
import { CATEGORY_LABEL } from "@/data/colleges";
import { getCollege } from "@/server/content/directory";

export const runtime = "nodejs";
export const alt = "College details";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Per-college share card: name, city, category and a few verifiable facts. */
export default async function Image({ params }: { params: Promise<{ site: string; slug: string }> }) {
  const { slug } = await params;
  const [site, c] = await Promise.all([getLiveSiteByKey((await params).site), getCollege(slug)]);
  if (!c) return renderOg(site);
  const fee = c.approxFee?.text && c.approxFee.text.length <= 30 ? `Fee: ${c.approxFee.text}` : "";
  return renderOg(site, {
    kicker: "College profile",
    title: c.name,
    subtitle: [c.affiliation, [c.city, c.state].filter((x, i, a) => x && a.indexOf(x) === i).join(", ")].filter(Boolean).join(" | "),
    facts: [CATEGORY_LABEL[c.category], c.ownership, c.programmeList.length ? `${c.programmeList.length} programmes` : "", fee],
  });
}
