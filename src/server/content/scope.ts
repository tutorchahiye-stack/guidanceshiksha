import { eq, isNull, or, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { getSiteByKey } from "../services/sites";
import type { SiteKey } from "../db/enums";
import { SITES_STATIC } from "./static-sites";

export { SITES_STATIC };
export const isSiteKey = (k: string): k is SiteKey => k === "guidance" || k === "jee" || k === "cuet";

/** Site id for a key; throws when the site row is missing (loader falls back to static data). */
export async function siteIdOf(siteKey: SiteKey): Promise<string> {
  const s = await getSiteByKey(siteKey);
  if (!s) throw new Error(`site "${siteKey}" is not in the database`);
  return s.id;
}

/** `site_id = <site> OR site_id IS NULL` (content shared by all sites). */
export const forSite = (col: PgColumn, siteId: string): SQL => or(eq(col, siteId), isNull(col)) as SQL;

export const iso = (d: Date | null | undefined): string | undefined => (d ? d.toISOString() : undefined);
export const isoDate = (d: Date | null | undefined): string => (d ? d.toISOString().slice(0, 10) : "");
