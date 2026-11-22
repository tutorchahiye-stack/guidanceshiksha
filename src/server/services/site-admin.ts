/** Validation + normalisation helpers for the Branding / Contact / SEO / Integrations admin screens (pure, no DB). */
import { z } from "zod";

/** "98211 00625", "+91-9821100625", "09821100625", "91 9821100625" -> "+91 98211 00625". Landlines with an STD code -> "+91 11 4276 5448". */
export function normalizeIndianPhone(input: string): string | null {
  let d = input.replace(/[^\d]/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  else if (d.length === 13 && d.startsWith("091")) d = d.slice(3);
  if (d.length !== 10) return null;
  if (/^[6-9]/.test(d)) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  if (/^1[1]/.test(d)) return `+91 ${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`; // Delhi landline
  if (/^[2-5]/.test(d) || /^1/.test(d)) return `+91 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  return null;
}
/** WhatsApp wa.me format: 91XXXXXXXXXX (digits only). */
export function normalizeWhatsapp(input: string): string | null {
  const p = normalizeIndianPhone(input);
  return p ? p.replace(/[^\d]/g, "") : null;
}

export const phoneField = z.string().trim().max(30).transform((v, ctx) => {
  const n = normalizeIndianPhone(v);
  if (!n) { ctx.addIssue({ code: "custom", message: `"${v}" is not a valid Indian phone number (10 digits)` }); return z.NEVER; }
  return n;
});
export const emailField = z.string().trim().toLowerCase().max(120).email("Enter a valid email address");
export const httpsUrl = z.string().trim().max(600).refine((v) => /^https?:\/\/[^\s]+\.[^\s]+/i.test(v), "Enter a full link starting with https://");

/** Accepts a plain Google Maps embed URL, or pasted <iframe ...src="..."> HTML (the src is extracted). */
export const mapEmbedField = z.string().trim().max(2000).transform((v, ctx) => {
  const src = /src\s*=\s*["']([^"']+)["']/i.exec(v)?.[1] ?? v;
  let u: URL;
  try { u = new URL(src); } catch { ctx.addIssue({ code: "custom", message: "Paste the embed link (or the whole iframe code) from Google Maps > Share > Embed a map" }); return z.NEVER; }
  const okHost = /(^|\.)google\.[a-z.]+$/i.test(u.hostname) && u.pathname.startsWith("/maps");
  if (u.protocol !== "https:" || !okHost) { ctx.addIssue({ code: "custom", message: "This is not a Google Maps embed link" }); return z.NEVER; }
  return u.toString();
});
export const mapLinkField = httpsUrl.refine((v) => {
  try { const h = new URL(v).hostname; return /(^|\.)google\.[a-z.]+$/i.test(h) || h === "maps.app.goo.gl" || h === "goo.gl" || /(^|\.)bing\.com$/i.test(h) || /(^|\.)openstreetmap\.org$/i.test(h); } catch { return false; }
}, "Use a Google Maps link (Share > Copy link)");

export const SOCIAL_NAMES = ["Facebook", "Instagram", "YouTube", "X (Twitter)", "LinkedIn", "Telegram", "WhatsApp Channel", "Threads", "Pinterest"] as const;
export const socialItem = z.object({ name: z.string().trim().min(1).max(40), url: httpsUrl });

export const gaIdField = z.string().trim().max(40).regex(/^(G-[A-Z0-9]{4,14}|UA-\d+-\d+)?$/i, "GA4 IDs look like G-ABC123XYZ");
export const gtmIdField = z.string().trim().max(40).regex(/^(GTM-[A-Z0-9]{4,10})?$/i, "GTM IDs look like GTM-ABC123");
export const pixelIdField = z.string().trim().max(40).regex(/^(\d{8,20})?$/, "Meta Pixel IDs are 8 to 20 digits");
export const verificationField = z.string().trim().max(200).regex(/^[A-Za-z0-9_\-=.:]*$/, "Paste only the code (the content=... value), not the whole tag").transform((v) => v);

/** The head-office details shared by all three sites unless a site overrides them. */
export const HEAD_OFFICE_SITE = "guidance";

/** A YouTube playlist id from an id or any youtube.com URL containing ?list=... */
export function parsePlaylistId(input: string): string | null {
  const s = input.trim();
  const fromUrl = /[?&]list=([A-Za-z0-9_-]{10,64})/.exec(s)?.[1];
  const id = fromUrl ?? s;
  return /^[A-Za-z0-9_-]{10,64}$/.test(id) ? id : null;
}
