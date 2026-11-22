/**
 * Parser for the GGSIPU "List of Self Financing / Govt. Institutes for the Academic Session" PDF.
 * Uses text-item coordinates (pdfjs): left column = institute no / name / address, then programme, duration, intake
 * columns that share one baseline per programme row. Nothing is guessed: a value is only attached to a programme when it
 * sits on the same row; anything ambiguous stays null.
 */

export type PdfProgramme = { name: string; duration: string | null; intake: string | null };
export type PdfInstitute = {
  no: number; name: string; address: string; section: "self-financing" | "government"; pincode: string | null; programmes: PdfProgramme[];
};

type Item = { str: string; x: number; y: number; w: number };

const PIN_END = /(?:^|[^\d])([1-9]\d{2}\s?\d{3})(?!\d)/g;
export function lastPincode(s: string): string | null {
  let m: RegExpExecArray | null, last: string | null = null;
  PIN_END.lastIndex = 0;
  while ((m = PIN_END.exec(s))) last = m[1].replace(/\s/g, "");
  return last;
}

const tidy = (s: string) => s.replace(/\s+/g, " ").replace(/\s+([,.)])/g, "$1").trim();
const DUR_RE = /^\d+(?:\.\d+)?\s*(?:½|1\/2|½|�)?\s*(?:yrs?|years?|months?)$/i;

function firstSegment(s: string): [string, string] {
  // split at the first comma that is outside parentheses
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (c === "," && depth === 0) return [s.slice(0, i), s.slice(i + 1)];
  }
  return [s, ""];
}

export async function parseInstitutePdf(bytes: Uint8Array): Promise<{ institutes: PdfInstitute[]; warnings: string[] }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true, verbosity: 0 }).promise;
  const institutes: PdfInstitute[] = [];
  const warnings: string[] = [];
  let section: PdfInstitute["section"] = "self-financing";
  let progX = 318, durX = 455;
  let cur: PdfInstitute | null = null;
  let leftLines: { y: number; text: string; end: number }[] = [];

  const flushName = () => {
    if (!cur || !leftLines.length) { leftLines = []; return; }
    const lines = leftLines.map((l) => ({ ...l }));
    let name = lines[0].text;
    let i = 1;
    // wrapped name: first line reaches the column edge, the next one does not start like an address (digit)
    while (i < lines.length && i < 3) {
      const nxt = lines[i].text;
      const firstWord = nxt.split(/[\s,]/)[0] ?? "";
      const full = lines[i - 1].end + 3.6 * (firstWord.length + 1) > progX - 3;
      if (!full || /^\d/.test(nxt)) break;
      const [seg, rest] = firstSegment(nxt);
      name = `${name} ${seg}`;
      lines[i] = { ...lines[i], text: tidy(rest) };
      if (rest.trim()) break;
      i++;
    }
    // a name that ran into the address: "Management, A4" / "... Campus B-12" -> cut at the first top-level comma or address-like token
    let extra = "";
    while (/(and|of|&|for|the|Dr\.?)$/i.test(name.trim()) && i < lines.length && !/^\d/.test(lines[i].text)) {
      const [seg, rest] = firstSegment(lines[i].text);
      name = `${name} ${seg}`; lines[i] = { ...lines[i], text: tidy(rest) }; if (rest.trim()) break; i++;
    }
    const [head, afterComma] = firstSegment(name);
    if (afterComma.trim()) { name = head; extra = afterComma.trim(); }
    const toks = name.split(" ");
    const cut = toks.findIndex((t, k) => k >= 3 && /^[A-Z]{1,2}-?\d/.test(t));
    if (cut > 0) { extra = `${toks.slice(cut).join(" ")} ${extra}`.trim(); name = toks.slice(0, cut).join(" "); }
    cur.name = tidy(name).replace(/[,\s]+$/, "");
    cur.address = tidy(`${extra} ${lines.slice(i).map((l) => l.text).join(" ")}`).replace(/\(NEW INSTITUTE\)/gi, "").replace(/^[,\s-]+|[,\s]+$/g, "").trim();
    cur.pincode = lastPincode(cur.address);
    leftLines = [];
  };

  for (let pn = 1; pn <= doc.numPages; pn++) {
    const page = await doc.getPage(pn);
    const tc = await page.getTextContent();
    const items: Item[] = (tc.items as { str: string; transform: number[]; width: number }[])
      .filter((i) => i.str.trim() !== "")
      .map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width }));
    const pageText = items.map((i) => i.str).join(" ");
    if (/List of Govt\. Institutes/i.test(pageText) && section !== "government") { flushName(); section = "government"; }
    for (const it of items) {
      if (it.str.trim() === "PROGRAMME") { progX = Math.round(it.x) - 1; }
      if (it.str.trim() === "Duration") durX = Math.round(it.x);
    }
    // rows by baseline (top to bottom)
    const ys = [...new Set(items.map((i) => Math.round(i.y)))].sort((a, b) => b - a);
    for (const y of ys) {
      const row = items.filter((i) => Math.abs(i.y - y) <= 1.5).sort((a, b) => a.x - b.x);
      const left = row.filter((i) => i.x < progX - 8);
      const prog = row.filter((i) => i.x >= progX - 6 && i.x < durX - 12);
      const dur = row.filter((i) => i.x >= durX - 12 && i.x < durX + 40);
      const intake = row.filter((i) => i.x >= durX + 40);
      const leftText = tidy(left.map((i) => i.str).join(" "));
      if (/^(S\.?|No\.?|S\.?\s*No\.?|Name of the Institute|List of )/i.test(leftText) || /FINAL|INTAKE FOR|A\.S\. 20/.test(tidy(row.map((r) => r.str).join(" ")))) continue;
      if (left.length) {
        const noItem = left.find((i) => i.x < 72 && /^\d{1,3}$/.test(i.str.trim()));
        if (noItem) {
          flushName();
          cur = { no: Number(noItem.str.trim()), name: "", address: "", section, pincode: null, programmes: [] };
          institutes.push(cur);
          const rest = left.filter((i) => i !== noItem);
          const t = tidy(rest.map((i) => i.str).join(" "));
          if (t) leftLines.push({ y, text: t, end: Math.max(...rest.map((i) => i.x + i.w)) });
        } else if (cur) {
          const t = tidy(left.map((i) => i.str).join(" "));
          if (t) leftLines.push({ y, text: t, end: Math.max(...left.map((i) => i.x + i.w)) });
        }
      }
      const pname = tidy(prog.map((i) => i.str).join(" "));
      const durS = tidy(dur.map((i) => i.str).join(" "));
      const intS = tidy(intake.map((i) => i.str).join(" "));
      if (cur && (pname || durS || intS)) {
        const okDur = DUR_RE.test(durS) ? durS.replace(/�/g, "½") : null;
        const okInt = /^\d{1,4}$/.test(intS) ? intS : null;
        if (pname) {
          const prev = cur.programmes[cur.programmes.length - 1];
          const open = prev ? prev.name.split("(").length > prev.name.split(")").length || /([&\-,]|(and|in|of|for|to|with))$/i.test(prev.name) : false;
          const fragment = /^[(a-z)]/.test(pname) && !!prev && !prev.duration && !prev.intake; // "(Advanced ...)" / "counseling" starting a row
          if (prev && (open || fragment) && !okDur && !okInt) prev.name = tidy(`${prev.name} ${pname}`); // wrapped programme name
          else cur.programmes.push({ name: pname, duration: okDur, intake: okInt });
        }
      }
    }
  }
  flushName();
  for (const inst of institutes) if (!inst.name) warnings.push(`institute #${inst.no} has no name`);
  return { institutes: institutes.filter((i) => i.name), warnings };
}
