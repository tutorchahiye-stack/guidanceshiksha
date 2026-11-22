import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, conflict, forbidden, route } from "../_lib/deps";
import { requireSiteFromQuery } from "../_lib/site";
import { legalPageVersions, legalPages } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { revalidateContent } from "@/server/content/revalidate";
import { STANDARD_LEGAL, cleanBlocks, isStandardLegal, legalBody, legalDto, slugField } from "@/server/services/legal-admin";

/** GET ?site=<key>: the site's legal pages (standard + custom), plus which standard pages are still missing. */
export const GET = route({ auth: "admin" }, async ({ site, admin }) => {
  const s = requireSiteFromQuery(site);
  if (!can(admin, s.id, "content", "view")) throw forbidden();
  const rows = await db.select().from(legalPages).where(and(eq(legalPages.siteId, s.id), isNull(legalPages.deletedAt))).orderBy(asc(legalPages.title));
  const have = new Set(rows.map((r) => r.slug));
  return {
    items: rows.map((r) => ({ ...legalDto(r), body: undefined, blocks: r.body.length })),
    missingStandard: STANDARD_LEGAL.filter((x) => !have.has(x.slug)),
  };
});

const create = z.object({ slug: slugField, title: z.string().trim().min(2).max(160), description: z.string().trim().max(400).nullable().optional(), body: legalBody.optional(), published: z.boolean().optional() });

/** POST ?site=<key>: create a standard page that is missing, or a custom page (e.g. cookie-policy). Writes version 1. */
export const POST = route({ auth: "admin", permission: { feature: "content", action: "create" }, body: create }, async ({ body, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const [dup] = await db.select({ id: legalPages.id, deletedAt: legalPages.deletedAt }).from(legalPages).where(and(eq(legalPages.siteId, s.id), eq(legalPages.slug, body.slug))).limit(1);
  if (dup && !dup.deletedAt) throw conflict(`A page with the address /${body.slug} already exists`);
  const blocks = cleanBlocks(body.body ?? []);
  const values = { siteId: s.id, slug: body.slug, title: body.title, description: body.description ?? null, body: blocks, version: 1, published: body.published ?? false, effectiveAt: new Date(), updatedBy: admin.userId, deletedAt: null };
  const row = await db.transaction(async (tx) => {
    const [r] = dup
      ? await tx.update(legalPages).set(values).where(eq(legalPages.id, dup.id)).returning()
      : await tx.insert(legalPages).values(values).returning();
    if (dup) await tx.delete(legalPageVersions).where(eq(legalPageVersions.pageId, r.id));
    await tx.insert(legalPageVersions).values({ pageId: r.id, version: 1, title: r.title, body: blocks, changedBy: admin.userId, note: isStandardLegal(r.slug) ? "Created" : "Custom page created" });
    return r;
  });
  await audit({ admin, ip, requestId }, { action: "legal.create", entity: "legal_page", entityId: row.id, siteId: s.id, after: { slug: row.slug, title: row.title } });
  revalidateContent("legal", s.key);
  return legalDto(row);
});
