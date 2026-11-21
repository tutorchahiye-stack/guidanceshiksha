import { badRequest } from "@/server/api";
import type { SiteRow } from "@/server/services/sites";

/** Admin routes that act on one site need `?site=<key>` (route() already verified the permission for it). */
export function requireSiteFromQuery(site: SiteRow | null): SiteRow {
  if (!site) throw badRequest("Pass ?site=<key> to choose a site");
  return site;
}
