import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit, badRequest, forbidden, route } from "../_lib/deps";
import { requireSiteFromQuery } from "../_lib/site";
import { siteSettings } from "@/server/db/schema";
import { db } from "@/server/db";
import { can } from "@/server/rbac";
import { clearSiteCache } from "@/server/services/sites";
import { revalidateContent } from "@/server/content/revalidate";
import { getStorageProvider } from "@/server/providers/storage";
import { envAllowsIndexing } from "@/lib/seo/hosts";
import { parsePlaylistId } from "@/server/services/site-admin";

const has = (k: string) => !!process.env[k];

/** Read-only status of the server-side integrations (never returns secrets) + this site's YouTube playlists. */
export const GET = route({ auth: "admin" }, async ({ site, admin }) => {
  const s = requireSiteFromQuery(site);
  if (!can(admin, s.id, "settings", "view")) throw forbidden();
  const [r] = await db.select({ ids: siteSettings.youtubePlaylistIds }).from(siteSettings).where(eq(siteSettings.siteId, s.id)).limit(1);
  return {
    site: { key: s.key, name: s.name },
    youtubePlaylistIds: r?.ids ?? [],
    providers: [
      { key: "storage", label: "File storage (images, PDFs)", on: getStorageProvider().name === "supabase", detail: getStorageProvider().name === "supabase" ? "Supabase Storage" : "Local disk (development only)", help: "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server." },
      { key: "email", label: "Email sending", on: has("RESEND_API_KEY"), detail: has("RESEND_API_KEY") ? "Resend" : "Not connected (emails are only logged)", help: "Set RESEND_API_KEY and EMAIL_FROM." },
      { key: "sms", label: "SMS / OTP", on: has("MSG91_AUTH_KEY"), detail: has("MSG91_AUTH_KEY") ? "MSG91" : "Not connected (OTP shown in logs only)", help: "Set MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID." },
      { key: "payments", label: "Online payments", on: has("RAZORPAY_KEY_ID") && has("RAZORPAY_KEY_SECRET"), detail: has("RAZORPAY_KEY_ID") ? "Razorpay" : "Test/mock mode", help: "Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET." },
      { key: "indexing", label: "Search engine indexing", on: envAllowsIndexing(), detail: envAllowsIndexing() ? "Allowed on production domains" : "OFF: every page is noindex", help: "Set ALLOW_INDEXING=1 on the production deployment when you are ready to go public." },
    ],
  };
});

const body = z.object({ youtubePlaylistIds: z.array(z.string().trim().max(300)).max(5, "Add at most 5 playlists") });

/** PATCH { youtubePlaylistIds: [id or youtube link, ...] } (links are converted to the id; duplicates removed). */
export const PATCH = route({ auth: "admin", permission: { feature: "settings", action: "edit" }, body }, async ({ body: b, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const ids: string[] = [];
  for (const raw of b.youtubePlaylistIds.filter(Boolean)) {
    const id = parsePlaylistId(raw);
    if (!id) throw badRequest(`"${raw}" is not a playlist ID or playlist link. A playlist ID starts with PL (for example PLxxxxxxxxxxxx).`);
    if (!ids.includes(id)) ids.push(id);
  }
  const [cur] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, s.id)).limit(1);
  if (!cur) throw badRequest("Site settings have not been created yet");
  await db.update(siteSettings).set({ youtubePlaylistIds: ids, updatedBy: admin.userId }).where(eq(siteSettings.siteId, s.id));
  clearSiteCache();
  await audit({ admin, ip, requestId }, { action: "integrations.youtube", entity: "site_settings", entityId: s.id, siteId: s.id, before: { youtubePlaylistIds: cur.youtubePlaylistIds }, after: { youtubePlaylistIds: ids } });
  revalidateContent("settings", s.key);
  return { youtubePlaylistIds: ids };
});
