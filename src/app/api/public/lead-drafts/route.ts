import { z } from "zod";
import { route } from "@/server/api";
import { assertRateLimit } from "@/server/api/ratelimit";
import { saveLeadDraft } from "@/server/services/leads";
import { trackingFields } from "@/server/content/leads";

const body = z.object({
  sessionId: z.string().trim().regex(/^[\w-]{8,64}$/, "Invalid session"),
  formKey: z.string().trim().regex(/^[\w.-]{1,40}$/, "Invalid form"),
  /** field name -> current value (only what the visitor typed; sensitive names are dropped server side as well). */
  fields: z.record(z.string().max(60), z.union([z.string().max(600), z.number(), z.boolean(), z.null()])).refine((o) => Object.keys(o).length <= 60, "Too many fields"),
  /** Last step / last field the visitor touched. */
  step: z.string().trim().max(80).optional(),
  pageUrl: trackingFields.pageUrl,
  utm: trackingFields.utm,
  referrer: z.string().trim().max(300).optional(),
  website: trackingFields.website,
});

/**
 * Partial form capture (debounced from the browser, flushed with sendBeacon on page hide). Always answers `{ saved }` with a tiny body.
 * Honeypot hits and not-yet-identifiable input answer saved:false without storing anything.
 */
export const POST = route({ body, rateLimit: { key: "lead-draft", limit: 120, windowSec: 600 } }, async ({ body, site, ip, req }) => {
  if (body.website) return { saved: false };
  await assertRateLimit(`lead-draft:s:${body.sessionId}`, { limit: 200, windowSec: 3600 });
  const r = await saveLeadDraft({
    siteId: site.id, sessionId: body.sessionId, formKey: body.formKey, fields: body.fields, step: body.step, utm: body.utm, pageUrl: body.pageUrl,
    referrer: body.referrer, ip, userAgent: req.headers.get("user-agent"),
  });
  return { saved: !!r };
});
