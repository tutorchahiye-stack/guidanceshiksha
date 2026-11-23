import { z } from "zod";
import { ApiResult, route } from "@/server/api";
import { registerStudent } from "@/server/auth/student";
import { GENDERS } from "@/components/portal/constants";
import { trackingFields } from "@/server/content/leads";
import { saveLeadDraft } from "@/server/services/leads";
import { emitEvent } from "@/server/services/outbox";

const today = () => new Date().toISOString().slice(0, 10);

/** Account = basic details only (name, mobile, e-mail, password). Parents' names, date of birth and gender are collected later in the application (step 5). */
const body = z.object({
  name: z.string().trim().min(2, "Enter the candidate name").max(80),
  father: z.string().trim().min(2, "Enter the father name").max(80).optional(),
  mother: z.string().trim().min(2, "Enter the mother name").max(80).optional(),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth").refine((d) => d >= "1960-01-01" && d <= today(), "Enter a valid date of birth").optional(),
  gender: z.string().refine((g) => GENDERS.includes(g), "Select a gender").optional(),
  mobile: z.string().regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number"),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email id")).pipe(z.string().max(120)),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  /** Attribution + browser session so the abandoned registration shows up in admin as an incomplete lead. */
  sessionId: trackingFields.sessionId,
  utm: trackingFields.utm,
  pageUrl: trackingFields.pageUrl,
});

/** Step 1 of sign-up: creates the (unverified) candidate and sends the mobile OTP. `devOtp` is present only with the mock SMS provider outside production. */
export const POST = route({ body, rateLimit: { key: "student-register", limit: 20, windowSec: 3600, failClosed: true } }, async ({ body: b, site, ip, req }) => {
  const profile: Record<string, unknown> = {};
  for (const k of ["father", "mother", "dob", "gender"] as const) if (b[k]) profile[k] = b[k];
  const r = await registerStudent({ name: b.name, mobile: b.mobile, email: b.email, password: b.password, siteId: site.id, profile }, ip);
  // never lose a registration lead: store what we know now (the draft is promoted to a lead once the OTP is verified)
  await saveLeadDraft({
    siteId: site.id, sessionId: b.sessionId ?? `reg-${r.studentId}`, formKey: "registration", step: "account",
    fields: { name: b.name, mobile: b.mobile, email: b.email }, utm: b.utm, pageUrl: b.pageUrl, ip, userAgent: req.headers.get("user-agent"),
  }).catch((e) => console.error("[register] draft failed:", e instanceof Error ? e.message : e));
  await emitEvent({ siteId: site.id, type: "registration_started", aggregateType: "student", aggregateId: r.studentId, idempotencyKey: `registration_started:${r.studentId}:${site.id}`,
    payload: { name: b.name, mobile: b.mobile, email: b.email } });
  return new ApiResult({ mobile: b.mobile, resendInSec: 30, expiresInSec: 600, ...(r.devCode ? { devOtp: r.devCode } : {}) });
});
