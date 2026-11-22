import { getLiveSiteByKey } from "@/lib/content";
import { renderIcon } from "@/lib/seo/brand";

export const runtime = "nodejs";

const SIZES: Record<string, { px: number; maskable: boolean }> = {
  "32": { px: 32, maskable: false },
  "180": { px: 180, maskable: false },
  "192": { px: 192, maskable: false },
  "512": { px: 512, maskable: false },
  "512-maskable": { px: 512, maskable: true },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

/** PWA / schema logo icons: /icons/192, /icons/512, /icons/512-maskable (png). Static per site. */
export async function GET(_req: Request, ctx: { params: Promise<{ site: string; size: string }> }) {
  const { site, size } = await ctx.params;
  const spec = SIZES[size.replace(/\.png$/, "")];
  if (!spec) return new Response("Not found", { status: 404 });
  return renderIcon(await getLiveSiteByKey(site), spec.px, spec.maskable);
}
