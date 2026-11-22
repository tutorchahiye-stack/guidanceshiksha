/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, forbidden, route } from "../_lib/deps";
import { requireSiteFromQuery } from "../_lib/site";
import { siteSettings } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { clearSiteCache } from "@/server/services/sites";
import { revalidateContent } from "@/server/content/revalidate";
import { assetUrl } from "@/server/content/settings";
import { loadSiteAdmin } from "@/server/services/site-admin-load";
import {
  emailField, gaIdField, gtmIdField, mapEmbedField, mapLinkField, normalizeWhatsapp, phoneField, pixelIdField, socialItem, verificationField,
} from "@/server/services/site-admin";

const nullableKey = z.string().trim().max(300).nullable();
const emptyToNull = <T extends z.ZodType>(s: T) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), s.nullable());

const body = z.object({
  branding: z.object({ logoLightKey: nullableKey.optional(), logoDarkKey: nullableKey.optional(), iconKey: nullableKey.optional(), ogImageKey: nullableKey.optional() }).optional(),
  contact: z.object({
    phones: z.array(phoneField).max(2, "Only 2 phone numbers are shown on the site"),
    emails: z.array(emailField).max(2, "Only 2 email addresses are shown on the site"),
    whatsapp: z.string().trim().max(30).transform((v, ctx) => {
      if (!v) return "";
      const n = normalizeWhatsapp(v);
      if (!n) { ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit WhatsApp number" }); return z.NEVER; }
      return n;
    }),
    address: z.string().trim().max(500),
    mapUrl: emptyToNull(mapLinkField).optional(),
    mapEmbedUrl: emptyToNull(mapEmbedField).optional(),
    officeHours: z.string().trim().max(200),
    social: z.array(socialItem).max(15),
  }).optional(),
  seo: z.object({
    title: z.string().trim().max(70, "Keep the title under 70 characters"), description: z.string().trim().max(200, "Keep the description under 200 characters"),
    keywords: z.array(z.string().trim().min(1).max(60)).max(40),
    verification: z.object({ google: verificationField, bing: verificationField, yandex: verificationField, pinterest: verificationField }).partial().optional(),
  }).optional(),
  analytics: z.object({ gaId: gaIdField, gtmId: gtmIdField, metaPixelId: pixelIdField }).optional(),
});

const anyOf = (admin: any, siteId: string, features: ("settings" | "content" | "seo")[], action: "view" | "edit") => features.some((f) => can(admin, siteId, f, action));

export const GET = route({ auth: "admin" }, async ({ site, admin }) => {
  const s = requireSiteFromQuery(site);
  if (!anyOf(admin, s.id, ["settings", "content", "seo"], "view")) throw forbidden();
  return await loadSiteAdmin(s.key);
});

/** PATCH { branding?, contact?, seo?, analytics? }: only the sections you send are changed. */
export const PATCH = route({ auth: "admin", body }, async ({ body: b, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const sections = (["branding", "contact", "seo", "analytics"] as const).filter((k) => b[k] !== undefined);
  if (!sections.length) throw badRequest("Nothing to update");
  const need: Record<string, ("settings" | "content" | "seo")[]> = { branding: ["settings", "content"], contact: ["settings", "content"], seo: ["settings", "seo"], analytics: ["settings", "seo"] };
  for (const k of sections) if (!anyOf(admin, s.id, need[k], "edit")) throw forbidden(`You cannot change ${k} settings`);

  const [cur] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, s.id)).limit(1);
  if (!cur) throw badRequest("Site settings have not been created yet. Run the seed first.");
  const before = await loadSiteAdmin(s.key);
  const set: Record<string, unknown> = { updatedBy: admin.userId };

  if (b.branding) {
    const br = b.branding;
    if (br.logoLightKey !== undefined) set.logoLightKey = br.logoLightKey || null;
    if (br.logoDarkKey !== undefined) set.logoDarkKey = br.logoDarkKey || null;
    if (br.iconKey !== undefined) set.iconKey = br.iconKey || null;
    if (br.ogImageKey !== undefined) set.ogImageKey = br.ogImageKey || null;
    // keep the legacy SEO default in step with the OG image
    if (br.ogImageKey !== undefined) set.seo = { ...(b.seo ? {} : cur.seo), ...(b.seo ?? {}), ogImage: br.ogImageKey ? assetUrl(br.ogImageKey) : undefined };
  }
  if (b.contact) {
    const c = b.contact;
    const offices = [{ label: cur.contact.offices?.[0]?.label || "Head office", address: c.address }, ...(cur.contact.offices ?? []).slice(1)];
    set.contact = { ...cur.contact, phones: c.phones, emails: c.emails, whatsapp: c.whatsapp, offices: c.address ? offices : (cur.contact.offices ?? []).slice(1), hours: c.officeHours || undefined };
    set.address = c.address || null;
    set.mapUrl = c.mapUrl ?? null;
    set.mapEmbedUrl = c.mapEmbedUrl ?? null;
    set.officeHours = c.officeHours || null;
    set.social = c.social;
  }
  if (b.seo) {
    const seoPrev = (set.seo as any) ?? cur.seo;
    set.seo = { ...seoPrev, title: b.seo.title, description: b.seo.description, keywords: b.seo.keywords };
    if (b.seo.verification) {
      const clean = Object.fromEntries(Object.entries(b.seo.verification).filter(([, v]) => v));
      set.extra = { ...cur.extra, verification: clean };
    }
  }
  if (b.analytics) {
    const a = b.analytics;
    set.analytics = Object.fromEntries(Object.entries({ gaId: a.gaId, gtmId: a.gtmId, metaPixelId: a.metaPixelId }).filter(([, v]) => v));
  }
  await db.update(siteSettings).set(set).where(eq(siteSettings.siteId, s.id));
  clearSiteCache();
  const after = await loadSiteAdmin(s.key);
  await audit({ admin, ip, requestId }, { action: "site.update", entity: "site_settings", entityId: s.id, siteId: s.id, before: pickSections(before, sections), after: pickSections(after, sections) });
  revalidateContent("settings", s.key);
  return after;
});

function pickSections(o: any, keys: readonly string[]) {
  return Object.fromEntries(keys.map((k) => [k, o?.[k]]));
}
