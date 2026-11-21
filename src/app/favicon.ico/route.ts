import { getLiveSite } from "@/lib/content";
import { renderIcon } from "@/lib/seo/brand";

export const runtime = "nodejs";

/** /favicon.ico fallback for crawlers and old browsers that ignore <link rel="icon">. Serves a 32px PNG (browsers sniff it). */
export async function GET() {
  return renderIcon(await getLiveSite(), 32);
}
