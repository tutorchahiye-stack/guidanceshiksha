/** Public lead capture shared by POST /api/public/leads and the lead-gated download request. */
import { z } from "zod";
import { after } from "next/server";
import { assertRateLimit } from "../api/ratelimit";
import { badRequest } from "../api/errors";
import { normalizeMobile } from "../auth/student";
import { createLead, type LeadRow } from "../services/leads";
import type { SiteRow } from "../services/sites";
import { getEmailProvider } from "../providers/email";
import { env } from "../env";
import { verifyCaptcha } from "../api/captcha";
import type { SiteKey } from "../db/enums";
import { getSiteSettings } from "./settings";

const text = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

/** Tracking fields every public form sends. */
export const trackingFields = {
  source: text(80),
  pageUrl: text(500),
  /** utm_* / gclid / fbclid captured client-side (from the URL, kept in sessionStorage). */
  utm: z.record(z.string().max(40), z.string().max(200)).refine((o) => Object.keys(o).length <= 30, "Too many tracking parameters").optional(),
  /** Honeypot: real users never fill this. Bots that do get a silent success. */
  website: text(200),
  /** Anonymous browser session + form key (links the final submit to the partial-form draft). */
  sessionId: z.string().trim().regex(/^[\w-]{8,64}$/).optional(),
  formKey: z.string().trim().max(40).optional(),
  /** Turnstile token (only checked when TURNSTILE_SECRET_KEY is configured). */
  captchaToken: z.string().max(2048).optional(),
};

export const leadBody = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100, "Name is too long"),
  mobile: z.string().trim().min(8, "Enter a valid 10-digit mobile number").max(20, "Enter a valid 10-digit mobile number"),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address").max(150)]).optional().transform((v) => v || undefined),
  city: text(80),
  course: text(120),
  message: text(1000),
  consent: z.boolean().optional().default(false),
  ...trackingFields,
});
export type LeadBody = z.infer<typeof leadBody>;

/** Fire-and-forget (runs after the response when inside a request; plain promise elsewhere). Never throws. */
export function runAfter(fn: () => Promise<unknown>): void {
  const safe = () => fn().catch((e) => console.error("[content] background task failed:", e instanceof Error ? e.message : e));
  try { after(safe); } catch { void safe(); }
}

async function notifySite(site: SiteRow, lead: LeadRow): Promise<void> {
  if (!env.resendApiKey) return; // only when a real email provider is configured
  const to = (await getSiteSettings(site.key as SiteKey)).contact.emails[0];
  if (!to) return;
  await getEmailProvider().send({
    to, replyTo: lead.email ?? undefined, subject: `New enquiry: ${lead.name} (${lead.course ?? lead.source})`,
    text: [`Site: ${site.name}`, `Name: ${lead.name}`, `Mobile: ${lead.mobile}`, lead.email && `Email: ${lead.email}`, lead.city && `City: ${lead.city}`, lead.course && `Course: ${lead.course}`,
      lead.message && `Message: ${lead.message}`, `Source: ${lead.source}`, lead.pageUrl && `Page: ${lead.pageUrl}`].filter(Boolean).join("\n"),
  });
}

/**
 * Validate + store a public lead. Returns null for honeypot hits (the caller answers with the normal success shape).
 * Rate limit: per IP is on the route; per site+mobile (3/hour) is enforced here. Duplicates are stored as status "duplicate".
 */
export async function submitPublicLead(site: SiteRow, body: LeadBody, ip: string, defaults: { source?: string; message?: string } = {}): Promise<LeadRow | null> {
  if (body.website) return null;
  await verifyCaptcha(body.captchaToken, ip);
  const mobile = normalizeMobile(body.mobile);
  if (!mobile) throw badRequest("Enter a valid 10-digit mobile number", [{ path: "mobile", message: "Enter a valid 10-digit mobile number" }]);
  await assertRateLimit(`lead:m:${site.id}:${mobile}`, { limit: 3, windowSec: 3600 });
  const lead = await createLead({
    siteId: site.id, source: body.source ?? defaults.source ?? "website", name: body.name, mobile, email: body.email, city: body.city, course: body.course,
    message: body.message ?? defaults.message, utm: body.utm, pageUrl: body.pageUrl, consent: body.consent, ip, sessionId: body.sessionId, formKey: body.formKey,
  });
  if (lead.status !== "duplicate") runAfter(() => notifySite(site, lead));
  return lead;
}
