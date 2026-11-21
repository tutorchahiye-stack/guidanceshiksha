/** Entity configs for the generic CRUD routes: /api/admin/content/[entity] and /api/admin/directory/[entity]. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { makeCrud, type CrudHandlers } from "./crud";
import { dateField, slugify } from "./util";
import {
  banners, collegeProgrammes, colleges, courses, departments, downloads, exams, faqs, notices, partnerInstitutes, posts, testimonials,
} from "@/server/db/schema";
import { COLLEGE_CATEGORIES, CONTENT_STATUSES } from "@/server/db/enums";
import { db } from "@/server/db";

const str = (n = 500) => z.string().trim().max(n);
const optStr = (n = 500) => z.string().trim().max(n).nullable().optional();
const strList = z.array(z.string().trim().max(500)).max(100);
const status = z.enum(CONTENT_STATUSES);
const int = z.number().int().min(-100000).max(100000);

const postBlock = z.object({ h: z.string().max(300).optional(), p: z.array(z.string().max(5000)).max(50).optional(), list: z.array(z.string().max(1000)).max(100).optional() });

// ---------------------------------------------------------------- content (site-scoped)
export const CONTENT: Record<string, CrudHandlers> = {
  notices: makeCrud({
    entity: "notice", table: notices, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "notices",
    search: [notices.title, notices.summary], sorts: { publishedAt: notices.publishedAt, title: notices.title, category: notices.category, status: notices.status, createdAt: notices.createdAt }, defaultSort: "publishedAt",
    filters: { status: notices.status, category: notices.category, source: notices.source }, boolFilters: { pinned: notices.pinned },
    create: z.object({ title: str(300).min(2), category: str(40), source: str(60), url: str(500).min(1), summary: optStr(2000), pinned: z.boolean(), status, publishedAt: dateField }),
    bulkFields: ["pinned", "status"],
    prepare: (d, { admin, existing }) => ({ ...d, ...(existing ? {} : { createdBy: admin.userId }), ...(d.publishedAt === null ? { publishedAt: new Date() } : {}) }),
  }),
  posts: makeCrud({
    entity: "post", table: posts, feature: "content", scoped: true, nullableSite: true, soft: true, tag: "posts",
    search: [posts.title, posts.slug, posts.excerpt], sorts: { updatedAt: posts.updatedAt, publishedAt: posts.publishedAt, title: posts.title, status: posts.status, type: posts.type }, defaultSort: "updatedAt",
    filters: { status: posts.status, type: posts.type, category: posts.category },
    create: z.object({
      type: z.enum(["news", "blog"]), slug: str(120).optional(), title: str(300).min(2), excerpt: optStr(1000), body: z.array(postBlock).max(200), category: optStr(60),
      readMins: z.number().int().min(1).max(120).nullable().optional(), status, publishedAt: dateField,
      seoTitle: optStr(200), seoDescription: optStr(400), ogImage: optStr(500),
    }),
    guarded: { feature: "seo", fields: ["seoTitle", "seoDescription", "ogImage"] }, bulkFields: ["status"],
    prepare: (d, { admin, existing }) => {
      const out: any = { ...d };
      if (out.slug !== undefined || (!existing && out.title)) out.slug = slugify(out.slug || out.title || "") || `post-${Date.now()}`;
      const st = out.status ?? existing?.status;
      if (st === "published" && out.publishedAt === undefined && !existing?.publishedAt) out.publishedAt = new Date();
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

// ---------------------------------------------------------------- directory (shared across sites; feature "colleges")
const programme = z.object({ name: str(200).min(1), dept: str(120).min(1), level: str(20), duration: optStr(40), intake: optStr(40) });

export const collegeCreate = z.object({
  slug: str(120).optional(), name: str(250).min(2), shortName: optStr(60), category: z.enum(COLLEGE_CATEGORIES), ownership: optStr(40), city: optStr(80), state: optStr(80),
  address: optStr(500), established: optStr(10), affiliation: optStr(200), approvals: strList.optional(), website: optStr(300), approxFeeText: optStr(200),
  approxFeeSourceUrl: optStr(300), about: optStr(5000), highlights: strList.optional(), contactPhone: optStr(40), contactEmail: optStr(120), sources: strList.optional(),
  logoKey: optStr(300), verified: z.boolean().optional(), featured: z.boolean().optional(), hidden: z.boolean().optional(), sortOrder: int.optional(),
  programmes: z.array(programme).max(300).optional(),
});

export async function saveProgrammes(tx: any, collegeId: string, list: z.infer<typeof programme>[]): Promise<void> {
  await tx.delete(collegeProgrammes).where(eq(collegeProgrammes.collegeId, collegeId));
  if (list.length) await tx.insert(collegeProgrammes).values(list.map((p, i) => ({ collegeId, ...p, sortOrder: i })));
}

const stripProgrammes = (d: any) => { const { programmes, ...rest } = d; void programmes; return rest; };

export const DIRECTORY: Record<string, CrudHandlers> = {
  colleges: makeCrud({
    entity: "college", table: colleges, feature: "colleges", scoped: false, soft: true, tag: "colleges",
    search: [colleges.name, colleges.shortName, colleges.city, colleges.affiliation],
    sorts: { name: colleges.name, city: colleges.city, category: colleges.category, updatedAt: colleges.updatedAt, sortOrder: colleges.sortOrder }, defaultSort: "name",
    filters: { category: colleges.category, city: colleges.city, ownership: colleges.ownership }, boolFilters: { featured: colleges.featured, hidden: colleges.hidden, verified: colleges.verified },
    create: collegeCreate, bulkFields: ["featured", "hidden", "verified"],
    prepare: (d, { existing }) => {
      const out: any = stripProgrammes(d);
      if (out.slug !== undefined || (!existing && out.name)) out.slug = slugify(out.slug || out.name || "");
      return out;
    },
    extraGet: async (row) => ({ programmes: await db.select().from(collegeProgrammes).where(eq(collegeProgrammes.collegeId, row.id)).orderBy(asc(collegeProgrammes.sortOrder)) }),
    afterWrite: async (tx, row, data) => { if (data.programmes) await saveProgrammes(tx, row.id, data.programmes); },
  }),
  departments: makeCrud({
    entity: "department", table: departments, feature: "colleges", scoped: false, soft: false, tag: "courses",
    search: [departments.title, departments.slug], sorts: { sortOrder: departments.sortOrder, title: departments.title }, defaultSort: "sortOrder",
    create: z.object({ slug: str(120).optional(), title: str(200).min(2), blurb: optStr(2000), eligibility: optStr(2000), exams: z.array(z.object({ label: str(120), slug: str(120) })).max(50).optional(), sortOrder: int.optional() }),
    prepare: (d, { existing }) => ({ ...d, ...(d.slug !== undefined || (!existing && d.title) ? { slug: slugify(d.slug || d.title || "") } : {}) }),
  }),
  courses: makeCrud({
    entity: "course", table: courses, feature: "colleges", scoped: false, soft: false, tag: "courses",
    search: [courses.name], sorts: { sortOrder: courses.sortOrder, name: courses.name, level: courses.level }, defaultSort: "name", filters: { level: courses.level, departmentId: courses.departmentId },
    create: z.object({ departmentId: z.string().max(64).nullable().optional(), name: str(200).min(2), level: str(20), sortOrder: int.optional() }),
  }),
  exams: makeCrud({
    entity: "exam", table: exams, feature: "colleges", scoped: false, soft: false, tag: "exams",
    search: [exams.name, exams.fullName, exams.slug], sorts: { sortOrder: exams.sortOrder, name: exams.name, updatedAt: exams.updatedAt }, defaultSort: "sortOrder", boolFilters: { published: exams.published },
    create: z.object({
      slug: str(120).optional(), name: str(120).min(1), fullName: optStr(300), examGroup: optStr(80), conductingBody: optStr(200), level: optStr(40), mode: optStr(40), short: optStr(500), about: optStr(5000),
      usedFor: strList.optional(), eligibility: strList.optional(), documents: strList.optional(), pattern: strList.optional(), website: optStr(300), collegesQuery: optStr(200),
      verify: strList.optional(), related: strList.optional(), sortOrder: int.optional(), published: z.boolean().optional(),
    }),
    bulkFields: ["published"],
    prepare: (d, { existing }) => ({ ...d, ...(d.slug !== undefined || (!existing && d.name) ? { slug: slugify(d.slug || d.name || "") } : {}) }),
  }),
};
