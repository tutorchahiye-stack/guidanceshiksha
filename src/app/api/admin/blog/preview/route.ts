import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { notFound, route } from "../../_lib/deps";
import { assertRowAccess } from "../../_lib/util";
import { posts } from "@/server/db/schema";
import { db } from "@/server/db";
import { blocksHtml, type Block } from "@/components/admin/blog/blocks";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Private preview of a post (any status, e.g. a draft) for the logged-in admin only: opened from the editor's Preview button. */
export const GET = route({ auth: "admin", permission: { feature: "content", action: "view" }, query: z.object({ id: z.string().min(1).max(64) }) }, async ({ query, admin }) => {
  const [p] = await db.select().from(posts).where(and(eq(posts.id, query.id), isNull(posts.deletedAt))).limit(1);
  if (!p) throw notFound("Post not found");
  await assertRowAccess(admin!, p.siteId, "content", "view");
  const body = (p.body as Block[]) ?? [];
  const feat = body.find((b) => b.featured)?.img;
  const when = p.scheduledAt ? `, scheduled ${p.scheduledAt.toISOString().slice(0, 16).replace("T", " ")} UTC` : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Preview: ${esc(p.title)}</title>
<style>body{font:17px/1.7 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:16px;color:#1e293b}h1{line-height:1.2}h2{margin-top:1.6em}img{max-width:100%;border-radius:8px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #cbd5e1;padding:6px}blockquote{border-left:4px solid #cbd5e1;margin:0;padding-left:12px;color:#475569}.bar{background:#fef3c7;border:1px solid #f59e0b;padding:8px 12px;border-radius:8px;font:14px system-ui}</style></head><body>
<p class="bar">Preview only (${esc(p.status)}${when}). Not visible to visitors until published.</p>
${feat?.src ? `<img src="${esc(feat.src)}" alt="${esc(feat.alt)}">` : ""}<h1>${esc(p.title)}</h1>${p.excerpt ? `<p><em>${esc(p.excerpt)}</em></p>` : ""}${blocksHtml(body.filter((b) => !b.featured))}</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
});
