import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { route } from "../../_lib/deps";
import { areas, cities, states } from "@/server/db/schema";
import { db } from "@/server/db";

/** Dropdown data: all states and cities (id/name/state/region); areas for ?cityId=. Not paginated. */
export const GET = route(
  { auth: "admin", permission: { feature: "colleges", action: "view" }, query: z.object({ cityId: z.string().uuid().optional(), stateId: z.string().uuid().optional() }) },
  async ({ query }) => {
    const st = await db.select({ id: states.id, name: states.name, code: states.code, active: states.active }).from(states).where(isNull(states.deletedAt)).orderBy(asc(states.name));
    const ct = await db.select({ id: cities.id, name: cities.name, stateId: cities.stateId, region: cities.region, kind: cities.kind, active: cities.active }).from(cities)
      .where(and(isNull(cities.deletedAt), query.stateId ? eq(cities.stateId, query.stateId) : undefined)).orderBy(asc(cities.sortOrder), asc(cities.name));
    const ar = query.cityId
      ? await db.select({ id: areas.id, name: areas.name, cityId: areas.cityId, pincodeId: areas.pincodeId }).from(areas).where(and(isNull(areas.deletedAt), eq(areas.cityId, query.cityId))).orderBy(asc(areas.name)).limit(3000)
      : [];
    return { states: st, cities: ct, areas: ar };
  },
);
