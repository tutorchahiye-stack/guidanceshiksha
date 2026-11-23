import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { counters } from "@/server/db/schema";
import { isSiteKey } from "@/lib/site";
import { getSiteByKey } from "@/server/services/sites";
import { assertRateLimit } from "@/server/api/ratelimit";
import { clientIp } from "@/server/api/route";

/** Counts a missing URL (sent by the 404 page in the visitor's browser, so crawlers that do not run JS are not counted). Shown in Admin > SEO > Missing pages. */
const IGNORE = /\.(php|asp|aspx|env|git|sql|bak|zip|ico|map|js|css|png|jpg|jpeg|gif|webp|svg|xml|txt)$|wp-|xmlrpc|\.well-known/i;

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { site?: string; path?: string };
    const path = (b.path ?? "").split(/[?#]/)[0].slice(0, 180);
    if (!isSiteKey(b.site ?? "") || !path.startsWith("/") || IGNORE.test(path) || /^\/(admin|api|_next)/.test(path)) return new Response(null, { status: 204 });
    await assertRateLimit(`log404:${clientIp(req)}`, { limit: 30, windowSec: 600 });
    const site = await getSiteByKey(b.site!);
    if (!site) return new Response(null, { status: 204 });
    await db.insert(counters).values({ siteId: site.id, name: `404:${path.toLowerCase().replace(/\/+$/, "") || "/"}`, value: 1 })
      .onConflictDoUpdate({ target: [counters.siteId, counters.name], set: { value: sql`${counters.value} + 1` } });
  } catch { /* logging must never break a page */ }
  return new Response(null, { status: 204 });
}
