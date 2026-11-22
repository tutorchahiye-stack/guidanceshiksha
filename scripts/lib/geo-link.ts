/** Link colleges to the geo masters (city_id / state_id / pincode). Only fills NULL references; never edits the text columns. */
import { and, eq, isNull } from "drizzle-orm";
import { nameKey } from "./import-common";

export const PIN_RE = /\b([1-9]\d{2}\s?\d{3})\b/;

export async function linkCollegesToGeo(): Promise<{ linked: number; pincodes: number; unmatched: string[] }> {
  const { db } = await import("../../src/server/db/client");
  const { cities, colleges, pincodes } = await import("../../src/server/db/schema");
  const cs = await db.select().from(cities);
  const byName = new Map<string, (typeof cs)[number]>();
  // exact names win over aliases; cities (kind = city) win over districts of the same name
  for (const c of cs) for (const k of [c.name, ...c.aliases]) {
    const key = nameKey(k);
    const cur = byName.get(key);
    if (!cur || (c.kind === "city" && cur.kind !== "city")) if (!cur || nameKey(c.name) === key) byName.set(key, c);
  }
  const rows = await db.select().from(colleges).where(and(isNull(colleges.deletedAt)));
  let linked = 0, pins = 0;
  const unmatched = new Set<string>();
  for (const r of rows) {
    const patch: Partial<typeof colleges.$inferInsert> = {};
    const m = r.address ? PIN_RE.exec(r.address) : null;
    const pin = r.pincode ?? (m ? m[1].replace(/\s/g, "") : null);
    let city = r.cityId ? cs.find((c) => c.id === r.cityId) : r.city ? byName.get(nameKey(r.city)) : undefined;
    if (pin && !r.pincodeId) {
      const [p] = await db.select().from(pincodes).where(eq(pincodes.pincode, pin)).limit(1);
      if (p) {
        patch.pincode = pin; patch.pincodeId = p.id; pins++;
        if (!city && p.cityId) city = cs.find((c) => c.id === p.cityId);
        if (!r.stateId) patch.stateId = p.stateId;
      } else if (!r.pincode) patch.pincode = pin; // keep the number even if the pincode master does not have it yet
    }
    if (city && !r.cityId) patch.cityId = city.id;
    if (city && !r.stateId && !patch.stateId) patch.stateId = city.stateId;
    if (!city && !r.cityId && r.city) unmatched.add(r.city);
    if (Object.keys(patch).length) { await db.update(colleges).set(patch).where(eq(colleges.id, r.id)); linked++; }
  }
  return { linked, pincodes: pins, unmatched: [...unmatched] };
}

