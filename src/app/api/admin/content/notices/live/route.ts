import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, conflict, created, notFound, route } from "../../../_lib/deps";
import { resolveWriteSite } from "../../../_lib/util";
import { notices } from "@/server/db/schema";
import { db } from "@/server/db";
import { fetchIpuNotices } from "@/lib/notices";
import { revalidateContent } from "@/server/content/revalidate";

/** Live-fetched IPU admission notices (read-only), flagged when already imported into the database. */
export const GET = route({ auth: "admin", permission: { feature: "content", action: "view" } }, async () => {
  const live = await fetchIpuNotices();
  const ids = live.map((n) => n.id);
  const have = ids.length ? await db.select({ externalId: notices.externalId, pinned: notices.pinned }).from(notices).where(and(inArray(notices.externalId, ids), isNotNull(notices.externalId), isNull(notices.deletedAt))) : [];
  return live.map((n) => ({ ...n, imported: have.some((h) => h.externalId === n.id), pinned: have.find((h) => h.externalId === n.id)?.pinned ?? false }));
});

/** Import one live notice as an editable, pinnable row (externalId = the IPU notice id, shown with the "IPU auto-fetched" badge). */
export const POST = route(
  { auth: "admin", permission: { feature: "content", action: "create" }, body: z.object({ id: z.string().min(1).max(200), siteKey: z.string().max(32).nullable().optional(), pinned: z.boolean().optional() }) },
  async ({ body, admin, site, ip, requestId }) => {
    const live = await fetchIpuNotices();
    const n = live.find((x) => x.id === body.id);
    if (!n) throw notFound("That notice is no longer on the IPU site");
    const w = await resolveWriteSite(admin, "content", "create", body.siteKey === undefined ? site?.key : body.siteKey, true);
    const [dupe] = await db.select({ id: notices.id }).from(notices).where(and(eq(notices.externalId, n.id), w.id ? eq(notices.siteId, w.id) : isNull(notices.siteId), isNull(notices.deletedAt))).limit(1);
    if (dupe) throw conflict("Already imported");
    const [row] = await db.insert(notices).values({
      siteId: w.id, title: n.title, category: n.category, source: n.source, url: n.url, pinned: !!body.pinned, status: "published",
      publishedAt: new Date(`${n.date}T00:00:00Z`), externalId: n.id, createdBy: admin.userId,
    }).returning();
    await audit({ admin, ip, requestId }, { action: "notice.import", entity: "notice", entityId: row.id, siteId: w.id, after: { title: row.title, externalId: row.externalId, pinned: row.pinned } });
    revalidateContent("notices", w.key);
    return created({ ...row, siteKey: w.key });
  },
);
