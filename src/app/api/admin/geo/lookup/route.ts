import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { route } from "../../_lib/deps";
import { areas, cities, pincodes, states } from "@/server/db/schema";
import { db } from "@/server/db";

/**
 * Pincode lookup used by the college Location tab: ?pincode=110075 -> post offices with their city/state,
 * the suggested state/city and the areas (localities) that belong to that pincode or share a post-office name.
 */
export const GET = route(
  { auth: "admin", permission: { feature: "colleges", action: "view" }, query: z.object({ pincode: z.string().trim().regex(/^\d{6}$/, "Pincode must be 6 digits") }) },
  async ({ query }) => {
    const rows = await db.select({
      id: pincodes.id, officeName: pincodes.officeName, district: pincodes.district, cityId: pincodes.cityId, stateId: pincodes.stateId, cityName: cities.name, stateName: states.name, region: cities.region,
    }).from(pincodes).leftJoin(cities, eq(cities.id, pincodes.cityId)).innerJoin(states, eq(states.id, pincodes.stateId)).where(eq(pincodes.pincode, query.pincode)).orderBy(asc(pincodes.officeName));
    if (!rows.length) return { pincode: query.pincode, found: false, offices: [], suggestion: null, areas: [] };
    const first = rows.find((r) => r.cityId) ?? rows[0];
    const ids = rows.map((r) => r.id);
    const names = rows.map((r) => r.officeName.replace(/\s+(S\.O|B\.O|H\.O|G\.P\.O|P\.O).*$/i, "").trim().toLowerCase());
    const ar = await db.select({ id: areas.id, name: areas.name, cityId: areas.cityId, pincodeId: areas.pincodeId }).from(areas)
      .where(and(isNull(areas.deletedAt), first.cityId ? eq(areas.cityId, first.cityId) : undefined, or(inArray(areas.pincodeId, ids), inArray(sql`lower(${areas.name})`, names))))
      .orderBy(asc(areas.name)).limit(50);
    return {
      pincode: query.pincode, found: true, offices: rows.map((r) => ({ id: r.id, officeName: r.officeName, district: r.district, cityName: r.cityName, stateName: r.stateName })),
      suggestion: { pincodeId: first.id, cityId: first.cityId, cityName: first.cityName ?? first.district, stateId: first.stateId, stateName: first.stateName, region: first.region },
      areas: ar,
    };
  },
);
