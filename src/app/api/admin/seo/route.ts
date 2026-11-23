import { z } from "zod";
import { audit, forbidden, route } from "../_lib/deps";
import { requireSiteFromQuery } from "../_lib/site";
import { LD_TYPES, getSeoConfig, updateSeoConfig } from "@/server/content/seo-config";
import { revalidateContent } from "@/server/content/revalidate";
import { getSiteSettings } from "@/server/content/settings";
import { isProdHost } from "@/lib/seo/hosts";
import type { SiteKey } from "@/server/db/enums";

const patch = z.object({
  titleTemplate: z.string().trim().max(120).refine((v) => !v || v.includes("%s"), "The template must contain %s where the page title goes").optional(),
  ogImage: z.string().trim().max(500).optional(),
  robotsDisallow: z.array(z.string().trim().max(200).regex(/^\//, "Each robots rule must start with /")).max(50).optional(),
  ldOff: z.array(z.enum(LD_TYPES)).optional(),
});

/** GET defaults + site-level facts (read-only canonical domain, title/description live in Admin > Site > SEO). */
export const GET = route({ auth: "admin", permission: { feature: "seo", action: "view" } }, async ({ site }) => {
  const s = requireSiteFromQuery(site);
  const key = s.key as SiteKey;
  const [cfg, st] = await Promise.all([getSeoConfig(key), getSiteSettings(key)]);
  return {
    site: { key, name: s.name, domain: s.domain, indexingMaster: process.env.ALLOW_INDEXING === "1", prodDomain: isProdHost(s.domain) },
    defaults: cfg.defaults, siteSeo: { title: st.seo.title, description: st.seo.description, keywords: st.seo.keywords, ogImage: st.branding.ogImage ?? st.seo.ogImage ?? null },
    counts: { pages: Object.keys(cfg.pages).length, redirects: cfg.redirects.length },
  };
});

export const PATCH = route({ auth: "admin", permission: { feature: "seo", action: "edit" }, body: patch }, async ({ body, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  if (!admin) throw forbidden();
  const { before, after } = await updateSeoConfig(s.key as SiteKey, (c) => {
    if (body.titleTemplate !== undefined) c.defaults.titleTemplate = body.titleTemplate;
    if (body.ogImage !== undefined) c.defaults.ogImage = body.ogImage || undefined;
    if (body.robotsDisallow) c.defaults.robotsDisallow = Array.from(new Set(body.robotsDisallow));
    if (body.ldOff) c.defaults.ldOff = body.ldOff;
    return c;
  }, admin.userId);
  await audit({ admin, ip, requestId }, { action: "seo.defaults", entity: "site_settings", siteId: s.id, before: before.defaults, after: after.defaults });
  revalidateContent("settings", s.key);
  return after.defaults;
});
