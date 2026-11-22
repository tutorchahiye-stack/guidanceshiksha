/** Entity configs for the generic CRUD routes: /api/admin/content/[entity] (site-scoped content). Catalog registries (colleges, courses, exams, geo) live in ./registry-catalog. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "zod";
import { makeCrud, type CrudHandlers } from "./crud";
import { badRequest } from "./deps";
import { dateField, slugify } from "./util";
import { banners, downloads, faqs, notices, partnerInstitutes, posts, testimonials } from "@/server/db/schema";
import { int, optStr, status, str } from "./zod-kit";

export { DIRECTORY, COURSES, GEO, collegeCreate, saveProgrammes } from "./registry-catalog";

/** Post body block. Classic shape {h,p,list} stays valid; richer blocks add optional keys (lvl, ordered, quote, img, faq, table). Inline marks in strings: **bold**, *italic*, [text](url). */
export const postBlock = z.object({
  h: z.string().max(300).optional(), lvl: z.union([z.literal(2), z.literal(3)]).optional(),
  p: z.array(z.string().max(5000)).max(50).optional(), list: z.array(z.string().max(1000)).max(100).optional(), ordered: z.boolean().optional(),
  featured: z.boolean().optional(), quote: z.boolean().optional(), cite: z.string().max(200).optional(),
  img: z.object({ src: z.string().max(600), alt: z.string().max(300), caption: z.string().max(300).optional() }).optional(),
  faq: z.array(z.object({ q: z.string().max(500), a: z.string().max(3000) })).max(50).optional(),
  table: z.object({ head: z.array(z.string().max(200)).max(12), rows: z.array(z.array(z.string().max(500)).max(12)).max(100) }).optional(),
});

// ---------------------------------------------------------------- content (site-scoped)
export const CONTENT: Record<string, CrudHandlers> = {
  notices: makeCrud({
    entity: "notice", table: notices, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "notices",
    search: [notices.title, notices.summary], sorts: { publishedAt: notices.publishedAt, title: notices.title, category: notices.category, status: notices.status, createdAt: notices.createdAt }, defaultSort: "publishedAt",
    filters: { status: notices.status, category: notices.category, source: notices.source }, boolFilters: { pinned: notices.pinned },
    create: z.object({ title: str(300).min(2), category: str(40), source: str(60), url: str(500).min(1), summary: optStr(2000), pinned: z.boolean(), status, publishedAt: dateField }),
    bulkFields: ["pinned", "status"],
    // Auto-fetched IPU notices (external_id set) are read-only apart from hide (status) and pin.
    prepare: (d, { admin, existing }) => {
      if (existing?.externalId) return Object.fromEntries(Object.entries(d).filter(([k]) => k === "status" || k === "pinned"));
      return { ...d, ...(existing ? {} : { createdBy: admin.userId }), ...(d.publishedAt === null ? { publishedAt: new Date() } : {}) };
    },
  }),
  posts: makeCrud({
    entity: "post", table: posts, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "posts",
    search: [posts.title, posts.slug, posts.excerpt], sorts: { updatedAt: posts.updatedAt, publishedAt: posts.publishedAt, title: posts.title, status: posts.status, type: posts.type }, defaultSort: "updatedAt",
    filters: { status: posts.status, type: posts.type, category: posts.category },
    create: z.object({
      type: z.enum(["news", "blog"]), slug: str(120).optional(), title: str(300).min(2), excerpt: optStr(1000), body: z.array(postBlock).max(300), category: optStr(60),
      readMins: z.number().int().min(1).max(120).nullable().optional(), status, publishedAt: dateField, scheduledAt: dateField,
      tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(), authorName: optStr(120),
      seoTitle: optStr(200), seoDescription: optStr(400), ogImage: optStr(600), canonicalUrl: optStr(600), focusKeyword: optStr(120), noindex: z.boolean().optional(),
      schemaType: z.enum(["Article", "NewsArticle", "BlogPosting", "FAQPage", "HowTo"]).nullable().optional(),
    }),
    guarded: { feature: "seo", fields: ["seoTitle", "seoDescription", "ogImage", "canonicalUrl", "focusKeyword", "noindex", "schemaType"] }, bulkFields: ["status", "noindex"],
    prepare: (d, { admin, existing }) => {
      const out: any = { ...d };
      if (out.slug !== undefined || (!existing && out.title)) out.slug = slugify(out.slug || out.title || "") || `post-${Date.now()}`;
      const st = out.status ?? existing?.status;
      if (st === "published" && out.publishedAt === undefined && !existing?.publishedAt) out.publishedAt = new Date();
      if (st === "scheduled" && !(out.scheduledAt ?? existing?.scheduledAt)) throw badRequest("Pick a date and time to schedule this post");
      if (!existing) out.authorId = admin.userId;
      return out;
    },
  }),
  faqs: makeCrud({
    entity: "faq", table: faqs, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "faqs",
    search: [faqs.question, faqs.answer, faqs.category], sorts: { sortOrder: faqs.sortOrder, category: faqs.category, question: faqs.question, updatedAt: faqs.updatedAt }, defaultSort: "updatedAt",
    filters: { category: faqs.category }, boolFilters: { published: faqs.published },
    create: z.object({ category: str(80).min(1), question: str(500).min(3), answer: str(5000).min(1), sortOrder: int.optional(), published: z.boolean() }),
    bulkFields: ["published"],
  }),
  downloads: makeCrud({
    entity: "download", table: downloads, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "downloads",
    search: [downloads.title, downloads.description], sorts: { sortOrder: downloads.sortOrder, title: downloads.title, updatedAt: downloads.updatedAt, downloadCount: downloads.downloadCount }, defaultSort: "updatedAt",
    filters: { category: downloads.category, fileType: downloads.fileType }, boolFilters: { published: downloads.published },
    create: z.object({
      slug: str(120).optional(), title: str(300).min(2), description: optStr(1000), fileType: str(20), category: optStr(80),
      storageBucket: optStr(80), storageKey: optStr(300), url: optStr(600), sizeLabel: optStr(40), leadGated: z.boolean(), sortOrder: int.optional(), published: z.boolean(),
    }),
    bulkFields: ["published", "leadGated"],
    prepare: (d, { existing }) => {
      const out: any = { ...d };
      if (out.slug !== undefined || (!existing && out.title)) out.slug = slugify(out.slug || out.title || "") || `file-${Date.now()}`;
      return out;
    },
  }),
  testimonials: makeCrud({
    entity: "testimonial", table: testimonials, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "testimonials",
    search: [testimonials.name, testimonials.text], sorts: { sortOrder: testimonials.sortOrder, name: testimonials.name, updatedAt: testimonials.updatedAt }, defaultSort: "updatedAt",
    boolFilters: { published: testimonials.published },
    create: z.object({ name: str(120).min(1), role: optStr(160), text: str(3000).min(3), rating: z.number().int().min(1).max(5).nullable().optional(), isPlaceholder: z.boolean().optional(), sortOrder: int.optional(), published: z.boolean() }),
    bulkFields: ["published"],
  }),
  banners: makeCrud({
    entity: "banner", table: banners, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "banners",
    search: [banners.title, banners.alt, banners.subtitle], sorts: { sortOrder: banners.sortOrder, title: banners.title, updatedAt: banners.updatedAt, startsAt: banners.startsAt }, defaultSort: "sortOrder",
    boolFilters: { active: banners.active },
    create: z.object({
      imageKey: optStr(300), imageUrl: optStr(600), mobileImageKey: optStr(300), mobileImageUrl: optStr(600), alt: str(200).min(1), title: optStr(200), subtitle: optStr(300), tone: optStr(20), href: str(600).min(1), cta: optStr(60),
      sortOrder: int.optional(), active: z.boolean(), startsAt: dateField, endsAt: dateField,
    }),
    bulkFields: ["active"],
  }),
  partners: makeCrud({
    entity: "partner", table: partnerInstitutes, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "partners",
    search: [partnerInstitutes.name, partnerInstitutes.city], sorts: { sortOrder: partnerInstitutes.sortOrder, name: partnerInstitutes.name, updatedAt: partnerInstitutes.updatedAt }, defaultSort: "sortOrder",
    boolFilters: { active: partnerInstitutes.active },
    create: z.object({ name: str(200).min(2), slug: optStr(120), logoKey: optStr(300), logoUrl: optStr(600), url: optStr(600), city: optStr(80), sortOrder: int.optional(), active: z.boolean() }),
    bulkFields: ["active"],
    prepare: (d) => ({ ...d, ...(d.name && d.slug === undefined ? { slug: slugify(d.name) } : {}) }),
  }),
};
