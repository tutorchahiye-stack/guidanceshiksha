import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, notFound, route } from "../../_lib/deps";
import { assertRowAccess, resolveWriteSite, slugify } from "../../_lib/util";
import { posts } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";

/** Copy a post as a DRAFT. `siteKey` = another site, "all" = every site; omit to stay on the same site. The slug is made unique on the target site. */
export const POST = route(
  { auth: "admin", permission: { feature: "content", action: "create" }, body: z.object({ id: z.string().min(1).max(64), siteKey: z.string().max(32).optional() }) },
  async ({ body, admin, ip, requestId }) => {
    const [src] = await db.select().from(posts).where(and(eq(posts.id, body.id), isNull(posts.deletedAt))).limit(1);
    if (!src) throw notFound("Post not found");
    await assertRowAccess(admin!, src.siteId, "content", "view");
    const target = body.siteKey ? await resolveWriteSite(admin!, "content", "create", body.siteKey, true) : { id: src.siteId, key: null as string | null };
    const base = slugify(src.slug) || "post";
    const taken = async (s: string) => !!(await db.select({ id: posts.id }).from(posts).where(and(eq(posts.slug, s), target.id ? eq(posts.siteId, target.id) : isNull(posts.siteId))).limit(1))[0];
    let slug = base;
    if (await taken(slug)) {
      slug = `${base}-copy`;
      for (let i = 2; (await taken(slug)) && i < 60; i++) slug = `${base}-copy-${i}`;
    }
    const copy = { ...src } as Partial<typeof src>;
    delete copy.id; delete copy.createdAt; delete copy.updatedAt; delete copy.deletedAt;
    const [row] = await db.insert(posts).values({ ...(copy as typeof src), siteId: target.id, slug, title: `${src.title} (copy)`, status: "draft", publishedAt: null, scheduledAt: null, authorId: admin!.userId }).returning({ id: posts.id, slug: posts.slug });
    await audit({ admin, ip, requestId }, { action: "post.duplicate", entity: "post", entityId: row.id, siteId: target.id, after: { from: src.id, slug } });
    revalidateContent("posts", target.key);
    return row;
  },
);
