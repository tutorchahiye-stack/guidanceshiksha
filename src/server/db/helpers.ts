import { sql } from "drizzle-orm";
import type { DbOrTx } from "./client";
import { counters } from "./schema";

/** Atomically increment and return the named counter for a site (race-safe via INSERT .. ON CONFLICT). */
export async function nextSeq(d: DbOrTx, siteId: string, name: string): Promise<number> {
  const [row] = await d
    .insert(counters)
    .values({ siteId, name, value: 1 })
    .onConflictDoUpdate({ target: [counters.siteId, counters.name], set: { value: sql`${counters.value} + 1` } })
    .returning({ value: counters.value });
  return row.value;
}

/** Application number: <PREFIX><YY><6-digit seq>, e.g. GS27000001. Series is per site and per year. */
export async function nextApplicationNo(d: DbOrTx, siteId: string, prefix: string, now = new Date()): Promise<string> {
  const yy = String(now.getFullYear() + 1).slice(-2); // admission-year series: apply in 2026 for 2027
  const n = await nextSeq(d, siteId, `application_no_${yy}`);
  return `${prefix}${yy}${String(n).padStart(6, "0")}`;
}

/** Receipt number: <PREFIX>R<YYMM><6-digit seq>. */
export async function nextReceiptNo(d: DbOrTx, siteId: string, prefix: string, now = new Date()): Promise<string> {
  const ym = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const n = await nextSeq(d, siteId, "receipt_no");
  return `${prefix}R${ym}${String(n).padStart(6, "0")}`;
}
