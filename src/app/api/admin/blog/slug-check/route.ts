import { and, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { route } from "../../_lib/deps";
import { slugify } from "../../_lib/util";
import { posts } from "@/server/db/schema";
import { db } from "@/server/db";
import { getSiteByKey } from "@/server/services/sites";

/** Is this slug free for a post on the given site (siteKey omitted/"all" = shared)? Suggests a free alternative. */
export const GET = route(
  { auth: "admin", permission: { feature: "content", action: "view" }, query: z.object({ slug: z.string().max(120), siteKey: z.string().max(32).optional(), exceptId: z.string().max(64).optional() }) },
  async ({ query }) => {
    const base = slugify(query.slug);
    const site = query.siteKey && query.siteKey !== "all" ? await getSiteByKey(query.siteKey) : null;
    const taken = async (s: string) => {
      const [r] = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.slug, s), site ? eq(posts.siteId, site.id) : isNull(posts.siteId), query.exceptId ? ne(posts.id, query.exceptId) : undefined)).limit(1);
      return !!r;
    };
    if (!base) return { slug: "", available: false, suggestion: null };
    if (!(await taken(base))) return { slug: base, available: true, suggestion: null };
    for (let i = 2; i < 50; i++) if (!(await taken(`${base}-${i}`))) return { slug: base, available: false, suggestion: `${base}-${i}` };
    return { slug: base, available: false, suggestion: `${base}-${Date.now()}` };
  },
);
