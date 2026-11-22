"use client";
/** Simple block editor (no dependencies): add / move / remove blocks; headings, paragraphs with bold-italic-link, lists, quote, image, FAQ, table. */
import { useRef } from "react";
import { MediaPicker } from "../media/MediaPicker";
import { Icon } from "../ui";
import { KIND_LABEL, kindOf, newBlock, type BKind, type Block } from "./blocks";

const ADD: BKind[] = ["h2", "h3", "p", "ul", "ol", "quote", "img", "faq", "table"];

function RichArea({ value, onChange, rows = 5, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const wrap = (a: string, b: string, fallback: string) => {
    const el = ref.current; if (!el) return;
    const s = el.selectionStart, e = el.selectionEnd;
    const mid = value.slice(s, e) || fallback;
    onChange(value.slice(0, s) + a + mid + b + value.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + a.length, s + a.length + mid.length); });
  };
  const link = () => { const u = window.prompt("Link address (https://... or /page)"); if (u) wrap("[", `](${u})`, "link text"); };
  return (
    <div>
      <div className="mb-1 flex gap-1" role="toolbar" aria-label="Text formatting">
        <button type="button" className="a-btn a-btn-sm" onClick={() => wrap("**", "**", "bold text")} aria-label="Bold"><b>B</b></button>
        <button type="button" className="a-btn a-btn-sm" onClick={() => wrap("*", "*", "italic text")} aria-label="Italic"><i>I</i></button>
        <button type="button" className="a-btn a-btn-sm" onClick={link}>Link</button>
      </div>
      <textarea ref={ref} className="a-textarea" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function BlockEditor({ blocks, onChange, site }: { blocks: Block[]; onChange: (b: Block[]) => void; site?: string }) {
  const upd = (i: number, p: Block) => onChange(blocks.map((b, j) => (j === i ? { ...b, ...p } : b)));
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= blocks.length) return; const n = [...blocks]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  const add = (k: BKind) => onChange([...blocks, newBlock(k)]);
  const lines = (s: string) => s.split("\n");

  return (
    <div className="flex flex-col gap-3">
      {blocks.length === 0 && <p className="a-muted">No content yet. Add your first block below.</p>}
      {blocks.map((b, i) => {
        if (b.featured) return null;
        const k = kindOf(b);
        return (
          <div key={i} className="a-card p-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="a-badge" data-tone="accent">{KIND_LABEL[k]}</span>
              <span className="ml-auto flex gap-1">
                <button type="button" className="a-btn a-btn-sm a-btn-ghost" aria-label="Move up" onClick={() => move(i, -1)}><Icon name="up" size={14} /></button>
                <button type="button" className="a-btn a-btn-sm a-btn-ghost" aria-label="Move down" onClick={() => move(i, 1)}><Icon name="down" size={14} /></button>
                <button type="button" className="a-btn a-btn-sm a-btn-ghost" aria-label="Remove block" onClick={() => onChange(blocks.filter((_, j) => j !== i))}><Icon name="trash" size={14} /></button>
              </span>
            </div>
            {(k === "h2" || k === "h3") && <input className="a-input" value={b.h ?? ""} placeholder="Heading" onChange={(e) => upd(i, { h: e.target.value })} />}
            {k === "p" && <RichArea value={(b.p ?? []).join("\n\n")} onChange={(v) => upd(i, { p: v.split(/\n{2,}/) })} placeholder="Write a paragraph. Leave a blank line for a new paragraph." />}
            {(k === "ul" || k === "ol") && <textarea className="a-textarea" rows={5} placeholder="One item per line" value={(b.list ?? []).join("\n")} onChange={(e) => upd(i, { list: lines(e.target.value) })} />}
            {k === "quote" && <div className="flex flex-col gap-2"><RichArea rows={3} value={(b.p ?? []).join("\n")} onChange={(v) => upd(i, { p: lines(v) })} placeholder="Quote" /><input className="a-input" placeholder="Who said it (optional)" value={b.cite ?? ""} onChange={(e) => upd(i, { cite: e.target.value })} /></div>}
            {k === "img" && b.img && (
              <div className="flex flex-col gap-2">
                <MediaPicker label="Image" accept="image" folder="blog" site={site} value={b.img.src} onChange={(a) => upd(i, { img: { ...b.img!, src: a?.url ?? "", alt: b.img!.alt || a?.alt || "" } })} />
                <input className="a-input" placeholder="Alt text (describe the image) *" value={b.img.alt} onChange={(e) => upd(i, { img: { ...b.img!, alt: e.target.value } })} />
                <input className="a-input" placeholder="Caption (optional)" value={b.img.caption ?? ""} onChange={(e) => upd(i, { img: { ...b.img!, caption: e.target.value } })} />
              </div>
            )}
            {k === "faq" && (
              <div className="flex flex-col gap-2">
                {(b.faq ?? []).map((f, j) => (
                  <div key={j} className="grid gap-1.5">
                    <input className="a-input" placeholder="Question" value={f.q} onChange={(e) => upd(i, { faq: b.faq!.map((x, y) => (y === j ? { ...x, q: e.target.value } : x)) })} />
                    <textarea className="a-textarea" rows={2} placeholder="Answer" value={f.a} onChange={(e) => upd(i, { faq: b.faq!.map((x, y) => (y === j ? { ...x, a: e.target.value } : x)) })} />
                    <button type="button" className="a-btn a-btn-sm a-btn-ghost self-start" onClick={() => upd(i, { faq: b.faq!.filter((_, y) => y !== j) })}>Remove question</button>
                  </div>
                ))}
                <button type="button" className="a-btn a-btn-sm self-start" onClick={() => upd(i, { faq: [...(b.faq ?? []), { q: "", a: "" }] })}>+ Add question</button>
              </div>
            )}
            {k === "table" && b.table && (
              <div className="flex flex-col gap-2">
                <input className="a-input" aria-label="Column headings" placeholder="Column headings separated by |" value={b.table.head.join(" | ")} onChange={(e) => upd(i, { table: { ...b.table!, head: e.target.value.split("|").map((x) => x.trim()) } })} />
                <textarea className="a-textarea" rows={5} aria-label="Rows" placeholder="One row per line, cells separated by |" value={b.table.rows.map((r) => r.join(" | ")).join("\n")}
                  onChange={(e) => upd(i, { table: { ...b.table!, rows: lines(e.target.value).map((r) => r.split("|").map((x) => x.trim())) } })} />
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Add a block">
        <span className="a-muted text-[13px]">Add:</span>
        {ADD.map((k) => <button key={k} type="button" className="a-btn a-btn-sm" onClick={() => add(k)}>+ {KIND_LABEL[k]}</button>)}
      </div>
    </div>
  );
}
