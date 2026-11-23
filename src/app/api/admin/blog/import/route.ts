import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, route } from "../../_lib/deps";
import { resolveWriteSite, slugify } from "../../_lib/util";
import { parseCsv } from "../../_lib/csvparse";
import { posts } from "@/server/db/schema";
import { db } from "@/server/db";
import { revalidateContent } from "@/server/content/revalidate";

/**
 * Import posts from CSV (columns: title, slug, type, category, tags, excerpt, body, author, meta_title, meta_description, status, published_at, focus_keyword).
 * `body` is plain text: paragraphs separated by a blank line, lines starting with "## " become headings.
 * Everything is created as a DRAFT unless asDraft is false and the row says published. Existing slugs on the target site are skipped (never overwritten).
 */
export const POST = route(
  { auth: "admin", permission: { feature: "content", action: "create" }, body: z.object({ csv: z.string().max(900_000), siteKey: z.string().max(32), asDraft: z.boolean().optional() }) },
  async ({ body, admin, ip, requestId }) => {
    const target = await resolveWriteSite(admin!, "content", "create", body.siteKey, true);
    const rows = parseCsv(body.csv);
    if (!rows.length) throw badRequest("The CSV needs a header row (title, slug, body, ...) and at least one post");
    if (rows.length > 300) throw badRequest("Import at most 300 posts at a time");
    let created = 0;
    const skipped: string[] = [];
    for (const [i, r] of rows.entries()) {
      const title = (r.title ?? "").trim();
      if (!title) { skipped.push(`Row ${i + 2}: no title`); continue; }
      const slug = slugify(r.slug || title);
      const [dup] = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.slug, slug), target.id ? eq(posts.siteId, target.id) : isNull(posts.siteId))).limit(1);
      if (dup) { skipped.push(`Row ${i + 2}: "${slug}" already exists`); continue; }
      const blocks = (r.body ?? "").split(/\r?\n\s*\r?\n/).map((x) => x.trim()).filter(Boolean).map((x) => (x.startsWith("## ") ? { h: x.slice(3).trim(), lvl: 2 as const } : { p: [x.replace(/\s*\r?\n\s*/g, " ")] }));
      const words = (r.body ?? "").split(/\s+/).filter(Boolean).length;
      const status = body.asDraft === false && ["published", "draft", "archived"].includes(r.status) ? (r.status as "published" | "draft" | "archived") : "draft";
      const when = r.publishedAt ? new Date(r.publishedAt) : null;
      await db.insert(posts).values({
        siteId: target.id, type: r.type === "news" ? "news" : "blog", slug, title, excerpt: r.excerpt || null, body: blocks, category: r.category || null, readMins: Math.max(1, Math.round(words / 200)),
        status, publishedAt: status === "published" ? (when && !isNaN(+when) ? when : new Date()) : null, seoTitle: r.metaTitle || null, seoDescription: r.metaDescription || null,
        tags: (r.tags ?? "").split(/[|;]/).map((t) => t.trim()).filter(Boolean), authorName: r.author || null, focusKeyword: r.focusKeyword || null, authorId: admin!.userId,
      });
      created++;
    }
    await audit({ admin, ip, requestId }, { action: "post.import", entity: "post", siteId: target.id, after: { created, skipped: skipped.length } });
    revalidateContent("posts", target.key);
    return { created, skipped: skipped.slice(0, 30) };
  },
);
