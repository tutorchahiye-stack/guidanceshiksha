import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, csvResponse, route, toCsv } from "../../_lib/deps";
import { siteKeyMap } from "../../_lib/util";
import { posts } from "@/server/db/schema";
import { db } from "@/server/db";

/** CSV of posts (news/blog) for the permitted sites. Filters: type, status. */
export const GET = route(
  { auth: "admin", permission: { feature: "content", action: "export" }, query: z.object({ type: z.enum(["news", "blog"]).optional(), status: z.enum(["draft", "scheduled", "published", "archived"]).optional() }) },
  async ({ query, sites, admin, ip, requestId }) => {
    const rows = await db.select().from(posts).where(and(isNull(posts.deletedAt), query.type ? eq(posts.type, query.type) : undefined, query.status ? eq(posts.status, query.status) : undefined)).orderBy(desc(posts.updatedAt)).limit(10000);
    const keys = await siteKeyMap();
    const ok = rows.filter((r) => !r.siteId || sites.includes(r.siteId));
    await audit({ admin, ip, requestId }, { action: "post.export", entity: "post", after: { rows: ok.length } });
    return csvResponse("posts.csv", toCsv(ok, [
      { header: "site", value: (r) => (r.siteId ? keys.get(r.siteId) : "all") }, { header: "type", value: (r) => r.type }, { header: "title", value: (r) => r.title }, { header: "slug", value: (r) => r.slug },
      { header: "status", value: (r) => r.status }, { header: "category", value: (r) => r.category }, { header: "tags", value: (r) => (r.tags ?? []).join("|") }, { header: "author", value: (r) => r.authorName },
      { header: "published_at", value: (r) => r.publishedAt }, { header: "focus_keyword", value: (r) => r.focusKeyword }, { header: "meta_title", value: (r) => r.seoTitle },
      { header: "meta_description", value: (r) => r.seoDescription }, { header: "noindex", value: (r) => (r.noindex ? "yes" : "no") },
    ]));
  },
);
