/**
 * Brand assets for generated images (OG, icons). Server only (node runtime).
 * A file in public/brand/<site>_brand wins over the generated mark: <site>-og.webp (1200x630) and <site>-icon.webp (square, >= 512px), converted to PNG with sharp.
 * No network fetches (fonts included): satori falls back to the bundled default font.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { SiteConfig } from "@/sites/types";
import { OG_SIZE } from "./metadata";

export const BRAND_DIR = path.join(process.cwd(), "public", "brand");

export async function readBrandFile(name: string): Promise<Buffer | null> {
  try {
    return await readFile(path.join(BRAND_DIR, name));
  } catch {
    return null;
  }
}

/** Brand files live in public/brand/<site>_brand/<site>-{icon,og,logo}.webp (older flat <site>-icon.png / -og.png still work). */
async function readSiteBrand(site: SiteConfig, kind: "icon" | "og"): Promise<Buffer | null> {
  for (const n of [`${site.key}_brand/${site.key}-${kind}.webp`, `${site.key}_brand/${site.key}-${kind}.png`, `${site.key}-${kind}.png`]) {
    const f = await readBrandFile(n);
    if (f) return f;
  }
  return null;
}

type Sharp = typeof import("sharp");
/** Cached per-process: converting webp -> png on every request would be wasteful (the responses are also CDN cached). */
const cache = new Map<string, Buffer>();
async function convert(key: string, src: Buffer, job: (sharp: Sharp) => Promise<Buffer>): Promise<Buffer | null> {
  const hit = cache.get(key);
  if (hit) return hit;
  try {
    const sharp = (await import("sharp")).default as unknown as Sharp;
    const out = await job(sharp);
    cache.set(key, out);
    return out;
  } catch {
    return null; // sharp unavailable or file unreadable: caller falls back to the generated art
  }
}

const LONG_CACHE = "public, max-age=2592000, s-maxage=31536000, stale-while-revalidate=604800";
const PNG_HEADERS = { "Content-Type": "image/png", "Cache-Control": LONG_CACHE };
export const pngResponse = (buf: Buffer): Response => new Response(new Uint8Array(buf), { headers: PNG_HEADERS });

/** Generated logo mark: rounded square in the site's accent colour with the short brand letters and an underline. */
export function BrandMark({ site, size }: { site: SiteConfig; size: number }) {
  const t = site.theme;
  const n = site.shortName.length;
  const fs = Math.round(size * (n <= 2 ? 0.5 : n === 3 ? 0.38 : 0.3));
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: size, height: size, borderRadius: Math.round(size * 0.22), background: `linear-gradient(135deg, ${t.accent}, ${t.navy})`, color: "#ffffff", fontSize: fs, fontWeight: 800, letterSpacing: -1 }}>
      <div style={{ display: "flex" }}>{site.shortName}</div>
      <div style={{ display: "flex", width: Math.round(size * 0.42), height: Math.max(2, Math.round(size * 0.05)), marginTop: Math.round(size * 0.04), borderRadius: 99, background: t.accent2 }} />
    </div>
  );
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export type OgInput = { kicker?: string; title?: string; subtitle?: string; facts?: string[] };

/** 1200x630 share card. Uses public/brand/<site>-og.png for the generic card when present. */
export async function renderOg(site: SiteConfig, input: OgInput = {}): Promise<Response> {
  const generic = !input.title;
  if (generic) {
    const file = await readSiteBrand(site, "og");
    if (file) {
      const out = await convert(`og:${site.key}`, file, async (sharp) => sharp(file).resize(OG_SIZE.width, OG_SIZE.height, { fit: "cover" }).png({ palette: true, quality: 90, compressionLevel: 9 }).toBuffer());
      if (out) return pngResponse(out);
    }
  }
  const t = site.theme;
  const title = clip(input.title || site.seo.title.split("|")[0].trim() || site.name, 110);
  const subtitle = clip(input.subtitle || (generic ? site.tagline : ""), 140);
  const facts = (input.facts ?? []).filter(Boolean).slice(0, 4).map((f) => clip(f, 34));
  const big = title.length > 70 ? 52 : title.length > 40 ? 62 : 74;
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "56px 72px", background: `linear-gradient(120deg, ${t.navyDark}, ${t.navy} 60%, ${t.blue || t.accent})`, color: "#ffffff" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <BrandMark site={site} size={84} />
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 24 }}>
            <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>{site.name}</div>
            <div style={{ display: "flex", fontSize: 22, color: t.accent2 }}>{input.kicker || site.domain}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", width: 120, height: 8, borderRadius: 99, background: t.accent2, marginBottom: 28 }} />
          <div style={{ display: "flex", fontSize: big, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1 }}>{title}</div>
          {subtitle ? <div style={{ display: "flex", fontSize: 32, marginTop: 22, opacity: 0.88, lineHeight: 1.3 }}>{subtitle}</div> : null}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex" }}>
            {facts.map((f) => (
              <div key={f} style={{ display: "flex", fontSize: 24, padding: "10px 22px", marginRight: 14, borderRadius: 99, background: "rgba(255,255,255,0.14)", border: "2px solid rgba(255,255,255,0.28)" }}>{f}</div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 24, opacity: 0.8 }}>{site.domain}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, headers: { "Cache-Control": LONG_CACHE } },
  );
}

/** Square icon at `px`. Prefers public/brand/<site>-icon.png. `maskable` keeps the mark inside the 80% safe zone on a full-bleed background. */
export async function renderIcon(site: SiteConfig, px: number, maskable = false): Promise<Response> {
  const file = await readSiteBrand(site, "icon");
  if (file) {
    const out = await convert(`icon:${site.key}:${px}:${maskable}`, file, async (sharp) => {
      if (!maskable) return sharp(file).resize(px, px, { fit: "cover" }).png().toBuffer();
      // maskable: keep the mark inside the 80% safe zone on a full-bleed brand background
      const inner = await sharp(file).resize(Math.round(px * 0.72), Math.round(px * 0.72), { fit: "cover" }).png().toBuffer();
      return sharp({ create: { width: px, height: px, channels: 4, background: site.theme.navy } }).composite([{ input: inner, gravity: "centre" }]).png().toBuffer();
    });
    if (out) return pngResponse(out);
  }
  const t = site.theme;
  if (maskable) {
    return new ImageResponse(
      (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: t.navy }}>
          <BrandMark site={site} size={Math.round(px * 0.62)} />
        </div>
      ),
      { width: px, height: px, headers: { "Cache-Control": LONG_CACHE } },
    );
  }
  return new ImageResponse(<BrandMark site={site} size={px} />, { width: px, height: px, headers: { "Cache-Control": LONG_CACHE } });
}
