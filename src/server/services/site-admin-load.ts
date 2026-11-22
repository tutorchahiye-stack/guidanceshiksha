/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import { mediaAssets, siteSettings } from "./../db/schema";
import { db } from "../db/client";
import { getSiteByKey } from "./sites";
import { assetUrl } from "../content/settings";
import { envAllowsIndexing } from "@/lib/seo/hosts";
import { HEAD_OFFICE_SITE } from "./site-admin";

async function keyInfo(key: string | null) {
  if (!key) return { key: null, url: null, mediaId: null as string | null };
  const [m] = await db.select({ id: mediaAssets.id }).from(mediaAssets).where(eq(mediaAssets.key, key)).limit(1);
  return { key, url: assetUrl(key) ?? null, mediaId: m?.id ?? null };
}

export async function loadSiteAdmin(siteKey: string) {
  const s = await getSiteByKey(siteKey);
  if (!s) return null;
  const [r] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, s.id)).limit(1);
  const head = siteKey === HEAD_OFFICE_SITE ? r : (await (async () => {
    const g = await getSiteByKey(HEAD_OFFICE_SITE);
    return g ? (await db.select().from(siteSettings).where(eq(siteSettings.siteId, g.id)).limit(1))[0] : undefined;
  })());
  const extra = (r?.extra ?? {}) as Record<string, any>;
  return {
    site: { id: s.id, key: s.key, name: s.name, domain: s.domain },
    branding: { logoLight: await keyInfo(r?.logoLightKey ?? null), logoDark: await keyInfo(r?.logoDarkKey ?? null), icon: await keyInfo(r?.iconKey ?? null), ogImage: await keyInfo(r?.ogImageKey ?? null) },
    contact: {
      phones: r?.contact.phones ?? [], emails: r?.contact.emails ?? [], whatsapp: r?.contact.whatsapp ?? "",
      address: r?.address ?? r?.contact.offices?.[0]?.address ?? "", mapUrl: r?.mapUrl ?? "", mapEmbedUrl: r?.mapEmbedUrl ?? "",
      officeHours: r?.officeHours ?? r?.contact.hours ?? "", social: r?.social ?? [],
    },
    headOffice: head ? {
      phones: head.contact.phones, emails: head.contact.emails, whatsapp: head.contact.whatsapp, address: head.address ?? head.contact.offices?.[0]?.address ?? "",
      mapUrl: head.mapUrl ?? "", mapEmbedUrl: head.mapEmbedUrl ?? "", officeHours: head.officeHours ?? head.contact.hours ?? "",
    } : null,
    seo: { title: r?.seo.title ?? "", description: r?.seo.description ?? "", keywords: r?.seo.keywords ?? [], verification: (extra.verification ?? {}) as Record<string, string> },
    analytics: { gaId: r?.analytics.gaId ?? "", gtmId: r?.analytics.gtmId ?? "", metaPixelId: r?.analytics.metaPixelId ?? "" },
    indexing: { allowIndexingEnv: process.env.ALLOW_INDEXING === "1", effective: envAllowsIndexing(), vercelEnv: process.env.VERCEL_ENV ?? null, nodeEnv: process.env.NODE_ENV ?? null },
  };
}

