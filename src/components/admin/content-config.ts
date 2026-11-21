/** Config for the Content screen: one entry per content entity served by /api/admin/content/[entity]. */
/* eslint-disable @typescript-eslint/no-explicit-any */

export type Block = { h?: string; p?: string[]; list?: string[] };
export type FieldType = "text" | "textarea" | "select" | "checkbox" | "number" | "datetime" | "url" | "image" | "file" | "blocks" | "status";
export type Field = {
  name: string; label: string; type?: FieldType; options?: { value: string; label: string }[]; wide?: boolean; hint?: string; req?: boolean;
  /** Storage-key field that goes with an image/file field. */
  keyName?: string; group?: "content" | "seo"; nullable?: boolean; showIf?: (row: Row) => boolean;
};
export type Row = Record<string, any>;
export type Entity = {
  key: string; tab: string; noun: string; path: string; fields: Field[]; fixed?: Record<string, unknown>; sort: string; dir?: "asc" | "desc";
  statusFilter?: boolean; publishedFilter?: boolean; search: string; bulk: { label: string; patch: Record<string, boolean | string> }[]; canSeo?: boolean;
};

const opts = (a: string[]) => a.map((v) => ({ value: v, label: v }));
export const STATUS_OPTS = [{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "scheduled", label: "Scheduled" }, { value: "archived", label: "Archived" }];

export const ENTITIES: Entity[] = [
  {
    key: "notices", tab: "Notices", noun: "notice", path: "notices", sort: "publishedAt", search: "Search notices", statusFilter: true,
    bulk: [{ label: "Pin", patch: { pinned: true } }, { label: "Unpin", patch: { pinned: false } }, { label: "Publish", patch: { status: "published" } }, { label: "Archive", patch: { status: "archived" } }],
    fields: [
      { name: "title", label: "Title", req: true, wide: true },
      { name: "category", label: "Category", type: "select", options: opts(["Admission", "Examination", "Counselling", "General", "Update"]) },
      { name: "source", label: "Source", type: "select", options: opts(["Guidance", "IPU", "NTA", "JEE Scholarship", "CUET Scholarship"]) },
      { name: "url", label: "Link", type: "url", req: true, wide: true, hint: "Where the notice links to (page or PDF)" },
      { name: "summary", label: "Summary", type: "textarea", wide: true },
      { name: "status", label: "Status", type: "status" },
      { name: "publishedAt", label: "Publish date", type: "datetime", hint: "A future date shows as scheduled" },
      { name: "pinned", label: "Pin to the top of the notice board and home page", type: "checkbox", wide: true },
    ],
  },
  {
    key: "news", tab: "News", noun: "news post", path: "posts", sort: "updatedAt", search: "Search news", statusFilter: true, canSeo: true, fixed: { type: "news" },
    bulk: [{ label: "Publish", patch: { status: "published" } }, { label: "Archive", patch: { status: "archived" } }],
    fields: [
      { name: "title", label: "Title", req: true, wide: true },
      { name: "category", label: "Category" }, { name: "readMins", label: "Read time (minutes)", type: "number" },
      { name: "excerpt", label: "Short text", type: "textarea", wide: true },
      { name: "bodyText", label: "Body", type: "blocks", wide: true, hint: "## Heading, - bullet, blank line between paragraphs" },
      { name: "status", label: "Status", type: "status" }, { name: "publishedAt", label: "Publish date", type: "datetime", hint: "A future date shows as scheduled" },
      { name: "slug", label: "URL slug", group: "seo", wide: true, hint: "Created from the title when empty" },
      { name: "seoTitle", label: "SEO title", group: "seo", wide: true }, { name: "seoDescription", label: "Meta description", type: "textarea", group: "seo", wide: true },
      { name: "ogImage", label: "Share image (Open Graph)", type: "image", group: "seo", wide: true },
    ],
  },
  {
    key: "blog", tab: "Blog", noun: "blog post", path: "posts", sort: "updatedAt", search: "Search blog", statusFilter: true, canSeo: true, fixed: { type: "blog" },
    bulk: [{ label: "Publish", patch: { status: "published" } }, { label: "Archive", patch: { status: "archived" } }],
    fields: [
      { name: "title", label: "Title", req: true, wide: true },
      { name: "category", label: "Category" }, { name: "readMins", label: "Read time (minutes)", type: "number" },
      { name: "excerpt", label: "Short text", type: "textarea", wide: true },
      { name: "bodyText", label: "Body", type: "blocks", wide: true, hint: "## Heading, - bullet, blank line between paragraphs" },
      { name: "status", label: "Status", type: "status" }, { name: "publishedAt", label: "Publish date", type: "datetime", hint: "A future date shows as scheduled" },
      { name: "slug", label: "URL slug", group: "seo", wide: true, hint: "Created from the title when empty" },
      { name: "seoTitle", label: "SEO title", group: "seo", wide: true }, { name: "seoDescription", label: "Meta description", type: "textarea", group: "seo", wide: true },
      { name: "ogImage", label: "Share image (Open Graph)", type: "image", group: "seo", wide: true },
    ],
  },
  {
    key: "faqs", tab: "FAQs", noun: "FAQ", path: "faqs", sort: "updatedAt", search: "Search FAQs", publishedFilter: true,
    bulk: [{ label: "Publish", patch: { published: true } }, { label: "Hide", patch: { published: false } }],
    fields: [
      { name: "category", label: "Category", req: true }, { name: "sortOrder", label: "Order", type: "number" },
      { name: "question", label: "Question", req: true, wide: true }, { name: "answer", label: "Answer", type: "textarea", req: true, wide: true },
      { name: "published", label: "Show on the website", type: "checkbox", wide: true },
    ],
  },
  {
    key: "downloads", tab: "Downloads", noun: "download", path: "downloads", sort: "updatedAt", search: "Search downloads", publishedFilter: true,
    bulk: [{ label: "Publish", patch: { published: true } }, { label: "Hide", patch: { published: false } }],
    fields: [
      { name: "title", label: "Title", req: true, wide: true }, { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "category", label: "Category" }, { name: "sortOrder", label: "Order", type: "number" },
      { name: "url", label: "File", type: "file", keyName: "storageKey", wide: true, hint: "Upload a PDF/image (up to 4 MB) or paste an external link below" },
      { name: "leadGated", label: "Ask for name and phone before download", type: "checkbox", wide: true },
      { name: "published", label: "Show on the website", type: "checkbox", wide: true },
    ],
  },
  {
    key: "testimonials", tab: "Testimonials", noun: "testimonial", path: "testimonials", sort: "updatedAt", search: "Search testimonials", publishedFilter: true,
    bulk: [{ label: "Publish", patch: { published: true } }, { label: "Hide", patch: { published: false } }],
    fields: [
      { name: "name", label: "Student name", req: true }, { name: "role", label: "Course / college" },
      { name: "rating", label: "Rating", type: "select", options: opts(["5", "4", "3", "2", "1"]) }, { name: "sortOrder", label: "Order", type: "number" },
      { name: "text", label: "Review", type: "textarea", req: true, wide: true },
      { name: "published", label: "Show on the website", type: "checkbox", wide: true },
    ],
  },
  {
    key: "banners", tab: "Banners", noun: "banner", path: "banners", sort: "sortOrder", dir: "asc", search: "Search banners",
    bulk: [{ label: "Turn on", patch: { active: true } }, { label: "Turn off", patch: { active: false } }],
    fields: [
      { name: "imageUrl", label: "Desktop image (recommended 1920 x 600 px)", type: "image", keyName: "imageKey", wide: true, hint: "Wide image, 1920 x 600 px (16:5), JPG/PNG/WebP up to 4 MB. Put the headline inside the picture; without an image a coloured background with the headline below is used." },
      { name: "mobileImageUrl", label: "Mobile image (recommended 800 x 1000 px)", type: "image", keyName: "mobileImageKey", wide: true, hint: "Tall image, 800 x 1000 px (4:5), shown on phones. If empty, the desktop image is used on phones too." },
      { name: "alt", label: "Image description (alt text)", req: true, wide: true },
      { name: "title", label: "Headline (only when there is no image)" }, { name: "subtitle", label: "Sub-headline (only when there is no image)" },
      { name: "href", label: "Link", req: true, wide: true }, { name: "cta", label: "Button text" },
      { name: "tone", label: "Background (no image)", type: "select", options: opts(["navy", "red", "green", "blue"]) }, { name: "sortOrder", label: "Slide order", type: "number" },
      { name: "startsAt", label: "Show from", type: "datetime", nullable: true }, { name: "endsAt", label: "Show until", type: "datetime", nullable: true },
      { name: "active", label: "Show this slide", type: "checkbox", wide: true },
    ],
  },
  {
    key: "partners", tab: "Partner institutes", noun: "partner institute", path: "partners", sort: "sortOrder", dir: "asc", search: "Search partners",
    bulk: [{ label: "Show", patch: { active: true } }, { label: "Hide", patch: { active: false } }],
    fields: [
      { name: "name", label: "Institute name", req: true, wide: true }, { name: "city", label: "City" }, { name: "sortOrder", label: "Order", type: "number" },
      { name: "url", label: "Website", type: "url", wide: true },
      { name: "logoUrl", label: "Logo", type: "image", keyName: "logoKey", wide: true, hint: "PNG/JPG/WebP up to 4 MB" },
      { name: "active", label: "Show on the website", type: "checkbox", wide: true },
    ],
  },
];

// ---------------------------------------------------------------- post body <-> text
export function blocksToText(blocks: Block[] | undefined): string {
  return (blocks ?? []).map((b) => [b.h ? `## ${b.h}` : "", ...(b.p ?? []), ...(b.list ?? []).map((x) => `- ${x}`)].filter(Boolean).join("\n\n").replace(/\n\n- /g, "\n- ")).join("\n\n");
}
export function textToBlocks(text: string): Block[] {
  const out: Block[] = [];
  let cur: Block | null = null;
  const flush = () => { if (cur && (cur.h || cur.p?.length || cur.list?.length)) out.push(cur); cur = null; };
  for (const chunk of text.split(/\n{2,}/)) {
    const t = chunk.trim();
    if (!t) continue;
    if (t.startsWith("## ")) { flush(); cur = { h: t.slice(3).trim() }; continue; }
    cur ??= {};
    const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.every((l) => l.startsWith("- "))) cur.list = [...(cur.list ?? []), ...lines.map((l) => l.slice(2).trim())];
    else cur.p = [...(cur.p ?? []), lines.join(" ")];
  }
  flush();
  return out;
}

// ---------------------------------------------------------------- date helpers
export const toLocalInput = (iso?: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromLocalInput = (v: string): string | null => (v ? new Date(v).toISOString() : null);
export const isScheduled = (r: Row): boolean => r.status === "published" && !!r.publishedAt && new Date(r.publishedAt).getTime() > Date.now();
export const uiStatus = (r: Row): string => (isScheduled(r) ? "scheduled" : r.status);
export const slugify = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
