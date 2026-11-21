import { z } from "zod";
import { and, eq, isNull, sql } from "drizzle-orm";
import { route, notFound, badRequest } from "@/server/api";
import { downloads } from "@/server/db/schema";
import { getStorageProvider } from "@/server/providers/storage";
import { submitPublicLead, trackingFields } from "@/server/content/leads";
import { forSite } from "@/server/content/scope";

const body = z.object({
  slug: z.string().trim().min(1).max(120),
  name: z.string().trim().max(100).optional(),
  mobile: z.string().trim().max(20).optional(),
  email: z.union([z.literal(""), z.string().trim().email().max(150)]).optional(),
  city: z.string().trim().max(80).optional(),
  consent: z.boolean().optional().default(false),
  ...trackingFields,
});

/**
 * Lead-gated download: POST { slug, name, mobile, ... } -> { url, title }. Gated files need a valid name + mobile
 * (stored as a lead with source "Download: <title>"); ungated private files can be requested with just the slug.
 * The file URL is never present in the public list for gated/private files.
 */
export const POST = route(
  { body, rateLimit: { key: "dl", limit: 20, windowSec: 600 } },
  async ({ body, site, ip, db }) => {
    const rows = await db.select().from(downloads)
      .where(and(eq(downloads.slug, body.slug), forSite(downloads.siteId, site.id), isNull(downloads.deletedAt), eq(downloads.published, true)));
    const d = rows.find((r) => r.siteId === site.id) ?? rows[0];
    if (!d || (!d.storageKey && !d.url)) throw notFound("This file is not available yet");

    if (d.leadGated) {
      if (!body.name || body.name.length < 2) throw badRequest("Please enter your name", [{ path: "name", message: "Please enter your name" }]);
      if (!body.mobile) throw badRequest("Enter a valid 10-digit mobile number", [{ path: "mobile", message: "Enter a valid 10-digit mobile number" }]);
      const lead = await submitPublicLead(site, {
        name: body.name, mobile: body.mobile, email: body.email || undefined, city: body.city, course: undefined, message: undefined,
        consent: body.consent, source: body.source ?? `Download: ${d.title}`, pageUrl: body.pageUrl, utm: body.utm, website: body.website,
      }, ip, { source: `Download: ${d.title}`, message: `Requested download: ${d.title}` });
      if (!lead) return { url: null, title: d.title }; // honeypot: pretend success, give nothing
    }

    let url: string;
    if (d.storageKey) {
      const store = getStorageProvider();
      const bucket = d.storageBucket === "documents" ? "documents" : "public";
      url = bucket === "public" ? store.publicUrl("public", d.storageKey) : await store.signedUrl("documents", d.storageKey, 300);
    } else url = d.url as string;

    await db.update(downloads).set({ downloadCount: sql`${downloads.downloadCount} + 1` }).where(eq(downloads.id, d.id));
    return { url, title: d.title };
  },
);
