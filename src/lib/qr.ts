/**
 * Tiny QR code generator (byte mode, error correction L, versions 1-10 = up to 271 bytes). Pure functions, no dependencies,
 * safe to call on the server. `qrSvg(text)` returns an SVG string; `qrDataUri(text)` returns a data: URI usable in <img src>.
 */

// [blocks, ec codewords per block, total data codewords] for ECC level L
const VER: Record<number, [number, number, number]> = {
  1: [1, 7, 19], 2: [1, 10, 34], 3: [1, 15, 55], 4: [1, 20, 80], 5: [1, 26, 108],
  6: [2, 18, 136], 7: [2, 20, 156], 8: [2, 24, 194], 9: [2, 30, 232], 10: [4, 18, 274],
};
const ALIGN: Record<number, number[]> = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };

const EXP = new Array<number>(512);
const LOG = new Array<number>(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function rsRemainder(data: number[], degree: number): number[] {
  const div = new Array<number>(degree).fill(0);
  div[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) { div[j] = mul(div[j], root); if (j + 1 < degree) div[j] ^= div[j + 1]; }
    root = mul(root, 2);
  }
  const res = new Array<number>(degree).fill(0);
  for (const b of data) {
    const f = b ^ (res.shift() as number);
    res.push(0);
    for (let i = 0; i < degree; i++) res[i] ^= mul(div[i], f);
  }
  return res;
}

function encodeData(bytes: number[]): { version: number; words: number[] } {
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    const cap = VER[v][2] * 8;
    if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap) { version = v; break; }
  }
  if (!version) throw new Error("QR payload too long");
  const bits: number[] = [];
  const push = (val: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  push(4, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  const cap = VER[version][2] * 8;
  push(0, Math.min(4, cap - bits.length));
  while (bits.length % 8) bits.push(0);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0xec; words.length < VER[version][2]; pad ^= 0xec ^ 0x11) words.push(pad);
  return { version, words };
}

function interleave(version: number, data: number[]): number[] {
  const [nb, ecLen, total] = VER[version];
  const short = Math.floor(total / nb);
  const longFrom = nb - (total % nb);
  const blocks: number[][] = [];
  let k = 0;
  for (let i = 0; i < nb; i++) { const len = short + (i >= longFrom ? 1 : 0); blocks.push(data.slice(k, k + len)); k += len; }
  const ecs = blocks.map((b) => rsRemainder(b, ecLen));
  const out: number[] = [];
  for (let i = 0; i <= short; i++) blocks.forEach((b) => { if (i < b.length) out.push(b[i]); });
  for (let i = 0; i < ecLen; i++) ecs.forEach((e) => out.push(e[i]));
  return out;
}

export function qrMatrix(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text));
  const { version, words } = encodeData(bytes);
  const codewords = interleave(version, words);
  const size = 17 + 4 * version;
  const m: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fn: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, v: boolean) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = v; fn[y][x] = true; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
  };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const ap = ALIGN[version];
  ap.forEach((cy, i) => ap.forEach((cx, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const bit = (n: number, i: number) => ((n >>> i) & 1) === 1;
  const format = (mask: number) => {
    const data = (1 << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
    set(8, 7, bit(bits, 6)); set(8, 8, bit(bits, 7)); set(7, 8, bit(bits, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i));
    set(8, size - 8, true);
  };
  format(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) { const a = size - 11 + (i % 3); const b = Math.floor(i / 3); set(a, b, bit(bits, i)); set(b, a, bit(bits, i)); }
  }
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fn[y][x] && i < codewords.length * 8) { m[y][x] = bit(codewords[i >>> 3], 7 - (i & 7)); i++; }
      }
    }
  }
  const masks = [
    (x: number, y: number) => (x + y) % 2 === 0, (_x: number, y: number) => y % 2 === 0, (x: number) => x % 3 === 0, (x: number, y: number) => (x + y) % 3 === 0,
    (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const apply = (mask: number) => m.map((row, y) => row.map((v, x) => (!fn[y][x] && masks[mask](x, y) ? !v : v)));
  const penalty = (g: boolean[][]) => {
    let p = 0;
    for (let a = 0; a < size; a++) for (const horiz of [true, false]) {
      let run = 1;
      for (let b = 1; b < size; b++) {
        const cur = horiz ? g[a][b] : g[b][a];
        const prev = horiz ? g[a][b - 1] : g[b - 1][a];
        if (cur === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
      }
    }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (g[y][x] === g[y][x + 1] && g[y][x] === g[y + 1][x] && g[y][x] === g[y + 1][x + 1]) p += 3;
    return p;
  };
  let best = 0, bestP = Infinity;
  for (let k = 0; k < 8; k++) { const p = penalty(apply(k)); if (p < bestP) { bestP = p; best = k; } }
  const out = apply(best);
  m.forEach((row, y) => row.forEach((_v, x) => { m[y][x] = out[y][x]; }));
  format(best);
  return m;
}

/** SVG string for `text` (4-module quiet zone, one path). */
export function qrSvg(text: string, dark = "#0B2559"): string {
  const m = qrMatrix(text);
  const n = m.length;
  let d = "";
  m.forEach((row, y) => row.forEach((v, x) => { if (v) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="${dark}"/></svg>`;
}

export const qrDataUri = (text: string, dark?: string): string => {
  try { return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg(text, dark))}`; } catch { return ""; }
};
