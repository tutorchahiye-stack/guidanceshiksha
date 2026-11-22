import { and, asc, desc, eq, isNull, or } from "drizzle-orm";
import { audit, forbidden, route } from "../_lib/deps";
import { requireSiteFromQuery } from "../_lib/site";
import { resolveWriteSite } from "../_lib/util";
import { countdowns } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { revalidateContent } from "@/server/content/revalidate";
import { countdownCreateSchema, countdownDto, countdownFields } from "@/server/services/countdowns";

/** GET ?site=<key>: this site's countdowns plus the ones shared by all sites, highest priority first, with a live/scheduled/ended status. */
export const GET = route({ auth: "admin" }, async ({ site, admin }) => {
  const s = requireSiteFromQuery(site);
  if (!can(admin, s.id, "content", "view")) throw forbidden();
  const rows = await db.select().from(countdowns).where(and(isNull(countdowns.deletedAt), or(eq(countdowns.siteId, s.id), isNull(countdowns.siteId)))).orderBy(desc(countdowns.priority), asc(countdowns.targetAt));
  const items = rows.map(countdownDto);
  // the public strip uses the highest-priority live home_strip
  const winner = items.find((i) => i.status === "live" && i.placement === "home_strip");
  return { items, activeStripId: winner?.id ?? null };
});

/** POST ?site=<key> { label, targetAt, placement, priority, active, ..., shared? }. `shared: true` = show on all sites. */
export const POST = route({ auth: "admin", body: countdownCreateSchema }, async ({ body, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const w = await resolveWriteSite(admin, "content", "create", body.shared ? "all" : s.key, true);
  const { shared, ...data } = body;
  void shared;
  const [row] = await db.insert(countdowns).values({ ...countdownFields(data), label: data.label, targetAt: data.targetAt, siteId: w.id, createdBy: admin.userId, updatedBy: admin.userId }).returning();
  await audit({ admin, ip, requestId }, { action: "countdown.create", entity: "countdown", entityId: row.id, siteId: w.id, after: countdownDto(row) });
  revalidateContent("countdowns", w.key);
  return countdownDto(row);
});
