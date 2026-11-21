/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, forbidden, route } from "../_lib/deps";
import { dateField } from "../_lib/util";
import { siteSettings, sites } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { clearSiteCache } from "@/server/services/sites";
import { revalidateContent } from "@/server/content/revalidate";
import { requireSiteFromQuery } from "../_lib/site";

const hex = z.string().regex(/^#[0-9a-fA-F]{3,8}$/, "Use a hex colour like #1d4ed8");
const url = z.string().trim().max(500);

const settingsBody = z.object({
  // identity (sites table)
  name: z.string().trim().min(2).max(120).optional(), shortName: z.string().trim().min(1).max(20).optional(), tagline: z.string().trim().max(300).nullable().optional(),
  legalEntity: z.string().trim().max(200).nullable().optional(), domain: z.string().trim().min(3).max(120).optional(),
  // settings
  contact: z.object({ phones: z.array(z.string().trim().max(30)).max(10), emails: z.array(z.string().trim().max(120)).max(10), whatsapp: z.string().trim().max(30), offices: z.array(z.object({ label: z.string().max(80), address: z.string().max(500) })).max(10), hours: z.string().max(200).optional() }).optional(),
  countdownDate: dateField, countdownLabel: z.string().trim().max(120).nullable().optional(), countdownText: z.string().trim().max(300).nullable().optional(),
  theme: z.object({ navy: hex, navyDark: hex, accent: hex, accent2: hex, bg: hex, blue: hex.optional() }).optional(),
  seo: z.object({ title: z.string().trim().max(200), description: z.string().trim().max(500), keywords: z.array(z.string().trim().max(60)).max(40), ogImage: url.optional() }).optional(),
  social: z.array(z.object({ name: z.string().trim().min(1).max(40), url })).max(15).optional(),
  analytics: z.object({ gaId: z.string().trim().max(40).optional(), gtmId: z.string().trim().max(40).optional(), metaPixelId: z.string().trim().max(40).optional() }).optional(),
  registrationFeePaise: z.number().int().min(0).max(10_000_000).nullable().optional(),
  enabledFeatures: z.record(z.string().max(40), z.boolean()).optional(),
  extra: z.record(z.string().max(40), z.unknown()).optional(),
});

/** Which permission unlocks which field group (content editors may change contact + countdown; SEO needs seo or settings). */
const FIELD_FEATURES: Record<string, ("settings" | "content" | "seo")[]> = {
  contact: ["settings", "content"], countdownDate: ["settings", "content"], countdownLabel: ["settings", "content"], countdownText: ["settings", "content"], seo: ["settings", "seo"],
};
const SITE_ROW_FIELDS = ["name", "shortName", "tagline", "legalEntity", "domain"] as const;

async function snapshot(siteId: string) {
  const [site] = await db.select().from(sites).where(eq(sites.id, siteId)).limit(1);
  const [s] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, siteId)).limit(1);
  return { site, settings: s ?? null };
}

export const GET = route({ auth: "admin" }, async ({ site, admin }) => {
  const s = requireSiteFromQuery(site);
  if (!can(admin, s.id, "settings", "view") && !can(admin, s.id, "content", "view")) throw forbidden();
  const { site: row, settings } = await snapshot(s.id);
  return {
    site: { id: row.id, key: row.key, name: row.name, shortName: row.shortName, domain: row.domain, tagline: row.tagline, legalEntity: row.legalEntity },
    settings: settings ? { ...settings, updatedBy: undefined } : null,
  };
});

export const PATCH = route({ auth: "admin", body: settingsBody }, async ({ body, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const keys = Object.keys(body).filter((k) => (body as any)[k] !== undefined);
  if (!keys.length) throw badRequest("Nothing to update");
  for (const k of keys) {
    const need = FIELD_FEATURES[k] ?? ["settings"];
    if (!need.some((f) => can(admin, s.id, f, "edit"))) throw forbidden(`You cannot change "${k}"`);
  }
  if (body.domain !== undefined && !admin.isSuperAdmin) throw forbidden("Only a Super Admin can change the domain");
  const before = await snapshot(s.id);
  const siteSet: Record<string, unknown> = {};
  for (const k of SITE_ROW_FIELDS) if ((body as any)[k] !== undefined) siteSet[k] = (body as any)[k];
  if (Object.keys(siteSet).length) await db.update(sites).set(siteSet).where(eq(sites.id, s.id));
  const { name, shortName, tagline, legalEntity, domain, ...rest } = body;
  void name; void shortName; void tagline; void legalEntity; void domain;
  const patch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) patch[k] = v;
  if (Object.keys(patch).length || !before.settings) {
    patch.updatedBy = admin.userId;
    if (before.settings) await db.update(siteSettings).set(patch).where(eq(siteSettings.siteId, s.id));
    else await db.insert(siteSettings).values({
      siteId: s.id, contact: { phones: [], emails: [], whatsapp: "", offices: [] }, theme: { navy: "#0f2a5c", navyDark: "#0a1c40", accent: "#e11d48", accent2: "#f59e0b", bg: "#f8fafc" },
      seo: { title: s.name, description: "", keywords: [] }, ...patch,
    } as any);
  }
  clearSiteCache();
  const after = await snapshot(s.id);
  await audit({ admin, ip, requestId }, { action: "settings.update", entity: "site_settings", entityId: s.id, siteId: s.id, before: { fields: keys, settings: before.settings, site: before.site }, after: { settings: after.settings, site: after.site } });
  revalidateContent("settings", s.key);
  return { updated: keys };
});
