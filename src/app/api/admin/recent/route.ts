import { and, desc, inArray, notLike } from "drizzle-orm";
import { route } from "../_lib/deps";
import { pickLabel, siteKeyMap } from "../_lib/util";
import { auditLog } from "@/server/db/schema";
import { db } from "@/server/db";

const VERB: Record<string, string> = { create: "Added", update: "Updated", delete: "Deleted", bulk_update: "Bulk-updated", bulk_delete: "Bulk-deleted", status: "Changed status of", import: "Imported", merge: "Merged", note: "Noted on" };
const NOUN: Record<string, string> = { notice: "notice", post: "post", faq: "FAQ", download: "download", testimonial: "testimonial", banner: "banner", partner: "partner", college: "college", lead: "lead", site_settings: "site settings", application: "application", payment: "payment" };

/** "Recent changes" feed for the Quick Updates hub: content/lead/college/settings mutations on the admin's sites (any signed-in admin). */
export const GET = route({ auth: "admin" }, async ({ sites }) => {
  const rows = await db.select().from(auditLog).where(and(inArray(auditLog.siteId, sites), notLike(auditLog.action, "auth.%"), notLike(auditLog.action, "%.export"), notLike(auditLog.action, "%_view"))).orderBy(desc(auditLog.at)).limit(15);
  const keys = await siteKeyMap();
  return rows.map((r) => {
    const [ent, ...rest] = r.action.split(".");
    const label = pickLabel(r.after) || pickLabel(r.before);
    return { id: r.id, at: r.at, siteKey: r.siteId ? keys.get(r.siteId) ?? null : null, kind: ent, text: `${VERB[rest.join(".")] ?? rest.join(" ")} ${NOUN[ent] ?? ent}${label ? `: ${label}` : ""}`, by: r.userEmail };
  });
});
