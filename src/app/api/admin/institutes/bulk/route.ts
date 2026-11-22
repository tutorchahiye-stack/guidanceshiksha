import { and, eq, isNull, max } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, route } from "../../_lib/deps";
import { requireSiteFromQuery } from "../../_lib/site";
import { resolveWriteSite } from "../../_lib/util";
import { partnerInstitutes } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";
import { parseBulkNames, slugFor } from "@/server/services/institutes-admin";

/**
 * POST ?site=<key> { names: "one per line (optionally 'Name, City')", shared? }: adds many institutes at once (without logos; add those later).
 * Names that already exist on the site are skipped. Returns how many were added and skipped.
 */
export const POST = route({ auth: "admin", body: z.object({ names: z.union([z.string().max(60000), z.array(z.string().max(300)).max(500)]), shared: z.boolean().optional() }) }, async ({ body, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const w = await resolveWriteSite(admin, "content", "create", body.shared ? "all" : s.key, true);
  const parsed = parseBulkNames(body.names).slice(0, 300);
  if (!parsed.length) throw badRequest("Paste at least one institute name (one per line)");
  const siteCond = w.id ? eq(partnerInstitutes.siteId, w.id) : isNull(partnerInstitutes.siteId);
  const existing = await db.select({ name: partnerInstitutes.name }).from(partnerInstitutes).where(and(siteCond, isNull(partnerInstitutes.deletedAt)));
  const have = new Set(existing.map((e) => e.name.toLowerCase()));
  const fresh = parsed.filter((p) => !have.has(p.name.toLowerCase()));
  const [{ m }] = await db.select({ m: max(partnerInstitutes.sortOrder) }).from(partnerInstitutes).where(siteCond);
  let order = m ?? 0;
  if (fresh.length) await db.insert(partnerInstitutes).values(fresh.map((p) => ({ siteId: w.id, name: p.name, slug: slugFor(p.name), city: p.city, sortOrder: (order += 10), active: true })));
  await audit({ admin, ip, requestId }, { action: "institute.bulk", entity: "partner_institute", siteId: w.id, after: { added: fresh.length, skipped: parsed.length - fresh.length } });
  if (fresh.length) revalidateContent("partners", w.key);
  return { added: fresh.length, skipped: parsed.length - fresh.length, names: fresh.map((f) => f.name) };
});
