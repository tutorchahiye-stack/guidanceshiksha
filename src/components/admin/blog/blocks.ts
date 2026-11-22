/**
 * Post body blocks. Stored in posts.body (jsonb). Classic {h,p,list} blocks stay valid; richer blocks add optional keys.
 * Inline marks inside text: **bold**, *italic*, [text](https://link). Pure helpers (no React) so the public site can reuse them.
 */
export type Block = {
  h?: string; lvl?: 2 | 3; p?: string[]; list?: string[]; ordered?: boolean; quote?: boolean; cite?: string; /** Featured image block (kept first in the body; shown above the title, not inline). */ featured?: boolean;
  img?: { src: string; alt: string; caption?: string }; faq?: { q: string; a: string }[]; table?: { head: string[]; rows: string[][] };
};
export type BKind = "h2" | "h3" | "p" | "ul" | "ol" | "quote" | "img" | "faq" | "table";
export const KIND_LABEL: Record<BKind, string> = { h2: "Heading (H2)", h3: "Subheading (H3)", p: "Paragraph", ul: "Bullet list", ol: "Numbered list", quote: "Quote", img: "Image", faq: "FAQ", table: "Table" };

export function kindOf(b: Block): BKind {
  if (b.img) return "img";
  if (b.faq) return "faq";
  if (b.table) return "table";
  if (b.h !== undefined) return b.lvl === 3 ? "h3" : "h2";
  if (b.quote) return "quote";
  if (b.list) return b.ordered ? "ol" : "ul";
  return "p";
}
export function newBlock(k: BKind): Block {
  switch (k) {
    case "h2": return { h: "", lvl: 2 };
    case "h3": return { h: "", lvl: 3 };
    case "ul": return { list: [""] };
    case "ol": return { list: [""], ordered: true };
    case "quote": return { p: [""], quote: true };
    case "img": return { img: { src: "", alt: "" } };
    case "faq": return { faq: [{ q: "", a: "" }] };
    case "table": return { table: { head: ["Column 1", "Column 2"], rows: [["", ""]] } };
    default: return { p: [""] };
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export function inlineHtml(s: string): string {
  return esc(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
}
export const stripInline = (s: string): string => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1");

export function blocksHtml(blocks: Block[]): string {
  return blocks.map((b) => {
    switch (kindOf(b)) {
      case "h2": return `<h2>${inlineHtml(b.h ?? "")}</h2>`;
      case "h3": return `<h3>${inlineHtml(b.h ?? "")}</h3>`;
      case "ul": return `<ul>${(b.list ?? []).map((x) => `<li>${inlineHtml(x)}</li>`).join("")}</ul>`;
      case "ol": return `<ol>${(b.list ?? []).map((x) => `<li>${inlineHtml(x)}</li>`).join("")}</ol>`;
      case "quote": return `<blockquote>${(b.p ?? []).map((x) => `<p>${inlineHtml(x)}</p>`).join("")}${b.cite ? `<cite>${esc(b.cite)}</cite>` : ""}</blockquote>`;
      case "img": return b.img?.src ? `<figure><img src="${esc(b.img.src)}" alt="${esc(b.img.alt)}" style="max-width:100%"/>${b.img.caption ? `<figcaption>${esc(b.img.caption)}</figcaption>` : ""}</figure>` : "";
      case "faq": return `<section>${(b.faq ?? []).map((f) => `<details open><summary><strong>${inlineHtml(f.q)}</strong></summary><p>${inlineHtml(f.a)}</p></details>`).join("")}</section>`;
      case "table": return `<table><thead><tr>${(b.table?.head ?? []).map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${(b.table?.rows ?? []).map((r) => `<tr>${r.map((c) => `<td>${inlineHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      default: return (b.p ?? []).map((x) => `<p>${inlineHtml(x)}</p>`).join("");
    }
  }).join("\n");
}

export function blocksText(blocks: Block[]): string {
  return blocks.map((b) => [b.h, ...(b.p ?? []), ...(b.list ?? []), ...(b.faq ?? []).flatMap((f) => [f.q, f.a]), ...(b.table?.rows ?? []).flat(), b.img?.caption].filter(Boolean).map((x) => stripInline(String(x))).join(" ")).join("\n");
}
export const wordCount = (blocks: Block[]): number => blocksText(blocks).split(/\s+/).filter(Boolean).length;
export const readMinutes = (blocks: Block[]): number => Math.max(1, Math.round(wordCount(blocks) / 200));

/** Older posts keep heading + paragraphs + list in ONE block; split them so each is editable on its own. */
export function normalizeBlocks(blocks: Block[] | null | undefined): Block[] {
  const out: Block[] = [];
  for (const b of blocks ?? []) {
    const special = b.img || b.faq || b.table || b.quote || b.featured || b.lvl || b.ordered;
    if (special) { out.push(b); continue; }
    if (b.h !== undefined) out.push({ h: b.h, lvl: 2 });
    if (b.p?.length) out.push({ p: b.p });
    if (b.list?.length) out.push({ list: b.list });
    if (b.h === undefined && !b.p?.length && !b.list?.length) out.push(b);
  }
  return out;
}
