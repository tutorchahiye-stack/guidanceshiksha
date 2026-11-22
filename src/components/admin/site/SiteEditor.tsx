"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Guard, useAdmin } from "../AdminProvider";
import { api, errMsg, useApi } from "../api";
import { Badge, FormField, PageHeader, useToast } from "../ui";
import { MediaPicker, type MediaAsset } from "../media/MediaPicker";
import { Help, useWorkSite } from "./useWorkSite";

export type SiteTab = "branding" | "contact" | "seo";
const TABS: { key: SiteTab; label: string; href: string }[] = [
  { key: "branding", label: "Logos & images", href: "/admin/site" },
  { key: "contact", label: "Contact & map", href: "/admin/site/contact" },
  { key: "seo", label: "SEO & tracking", href: "/admin/site/seo" },
];

type Img = { key: string | null; url: string | null; mediaId: string | null };
type SiteData = {
  site: { key: string; name: string; domain: string };
  branding: { logoLight: Img; logoDark: Img; icon: Img; ogImage: Img };
  contact: { phones: string[]; emails: string[]; whatsapp: string; address: string; mapUrl: string; mapEmbedUrl: string; officeHours: string; social: { name: string; url: string }[] };
  headOffice: { phones: string[]; emails: string[]; whatsapp: string; address: string; mapUrl: string; mapEmbedUrl: string; officeHours: string } | null;
  seo: { title: string; description: string; keywords: string[]; verification: Record<string, string> };
  analytics: { gaId: string; gtmId: string; metaPixelId: string };
  indexing: { allowIndexingEnv: boolean; effective: boolean; vercelEnv: string | null; nodeEnv: string | null };
};

const SOCIAL = ["Facebook", "Instagram", "YouTube", "X (Twitter)", "LinkedIn", "Telegram", "WhatsApp Channel", "Threads", "Pinterest"];

export function SiteEditor({ tab }: { tab: SiteTab }) {
  const feature = tab === "seo" ? "seo" : "settings";
  return <Guard feature={feature}><Inner tab={tab} /></Guard>;
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="a-card p-4">
      <h2 className="a-h2">{title}</h2>
      {hint && <p className="a-muted mb-3 mt-0.5 text-[12.5px]">{hint}</p>}
      <div className={`grid gap-3 sm:grid-cols-2 ${hint ? "" : "mt-3"}`}>{children}</div>
    </section>
  );
}

function Inner({ tab }: { tab: SiteTab }) {
  const { can } = useAdmin();
  const toast = useToast();
  const ws = useWorkSite();
  const res = useApi<SiteData>("site", { site: ws.key });
  const [form, setForm] = useState<any>(null);
  const [orig, setOrig] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const editable = tab === "seo" ? can("seo", "edit") || can("settings", "edit") : can("settings", "edit") || can("content", "edit");

  useEffect(() => {
    const d = res.data;
    if (!d || d.site.key !== ws.key) { setForm(null); return; }
    const f = {
      logoLight: d.branding.logoLight, logoDark: d.branding.logoDark, icon: d.branding.icon, ogImage: d.branding.ogImage,
      phone1: d.contact.phones[0] ?? "", phone2: d.contact.phones[1] ?? "", email1: d.contact.emails[0] ?? "", email2: d.contact.emails[1] ?? "",
      whatsapp: d.contact.whatsapp, address: d.contact.address, mapUrl: d.contact.mapUrl, mapEmbedUrl: d.contact.mapEmbedUrl, officeHours: d.contact.officeHours, social: d.contact.social,
      seoTitle: d.seo.title, seoDescription: d.seo.description, keywords: d.seo.keywords.join(", "),
      vGoogle: d.seo.verification.google ?? "", vBing: d.seo.verification.bing ?? "", vYandex: d.seo.verification.yandex ?? "", vPinterest: d.seo.verification.pinterest ?? "",
      gaId: d.analytics.gaId, gtmId: d.analytics.gtmId, metaPixelId: d.analytics.metaPixelId,
    };
    setForm(f); setOrig(JSON.stringify(f)); setErr("");
  }, [res.data, ws.key]);

  const dirty = useMemo(() => !!form && JSON.stringify(form) !== orig, [form, orig]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = (p: any) => setForm((f: any) => ({ ...f, ...p }));
  const txt = (label: string, k: string, o: { hint?: string; placeholder?: string; max?: number; type?: string; wide?: boolean } = {}) => (
    <div className={o.wide ? "sm:col-span-2" : ""}>
      <FormField label={label} hint={o.hint}>{(id) => <input id={id} className="a-input" type={o.type ?? "text"} disabled={!editable} placeholder={o.placeholder} maxLength={o.max} value={form[k] ?? ""} onChange={(e) => set({ [k]: e.target.value })} />}</FormField>
    </div>
  );
  const pick = (k: "logoLight" | "logoDark" | "icon" | "ogImage", label: string, help: string, preview: "light" | "dark", folder: string) => (
    <MediaPicker label={label} help={help} preview={preview} folder={folder} site={ws.key} disabled={!editable} value={form[k].url}
      onChange={(a: MediaAsset | null) => set({ [k]: a ? { key: a.key, url: a.url, mediaId: a.id } : { key: null, url: null, mediaId: null } })} />
  );

  const payload = (): any => {
    if (tab === "branding") return { branding: { logoLightKey: form.logoLight.key, logoDarkKey: form.logoDark.key, iconKey: form.icon.key, ogImageKey: form.ogImage.key } };
    if (tab === "contact") {
      return { contact: {
        phones: [form.phone1, form.phone2].map((x: string) => x.trim()).filter(Boolean), emails: [form.email1, form.email2].map((x: string) => x.trim()).filter(Boolean), whatsapp: form.whatsapp.trim(),
        address: form.address.trim(), mapUrl: form.mapUrl.trim(), mapEmbedUrl: form.mapEmbedUrl.trim(), officeHours: form.officeHours.trim(),
        social: form.social.filter((s: any) => s.url.trim()).map((s: any) => ({ name: s.name, url: s.url.trim() })),
      } };
    }
    return {
      seo: { title: form.seoTitle.trim(), description: form.seoDescription.trim(), keywords: form.keywords.split(",").map((x: string) => x.trim()).filter(Boolean), verification: { google: form.vGoogle.trim(), bing: form.vBing.trim(), yandex: form.vYandex.trim(), pinterest: form.vPinterest.trim() } },
      analytics: { gaId: form.gaId.trim(), gtmId: form.gtmId.trim(), metaPixelId: form.metaPixelId.trim() },
    };
  };
  const save = async () => {
    setSaving(true); setErr("");
    try { await api("site", { method: "PATCH", body: payload(), query: { site: ws.key } }); toast("Saved. The website is updated."); res.reload(); }
    catch (e) { setErr(errMsg(e)); toast("Not saved. Please check the highlighted message."); } finally { setSaving(false); }
  };
  const copyHead = () => {
    const h = res.data?.headOffice;
    if (!h) return;
    set({ phone1: h.phones[0] ?? "", phone2: h.phones[1] ?? "", email1: h.emails[0] ?? "", email2: h.emails[1] ?? "", whatsapp: h.whatsapp, address: h.address, mapUrl: h.mapUrl, mapEmbedUrl: h.mapEmbedUrl, officeHours: h.officeHours });
    toast("Guidance head-office details filled in. Press Save to apply.");
  };

  return (
    <>
      <PageHeader title={tab === "branding" ? "Branding & logos" : tab === "contact" ? "Contact details & map" : "SEO & tracking"} subtitle={`Changes appear on ${res.data?.site.domain ?? "the website"} right after you save.`} actions={ws.picker} />
      <div className="a-tabs mb-4" role="tablist" aria-label="Site settings sections">
        {TABS.map((t) => (
          <Link key={t.key} href={t.href} role="tab" className="a-tab" aria-selected={tab === t.key}>{t.label}</Link>
        ))}
      </div>
      {res.error && <p role="alert" className="mb-3" style={{ color: "var(--a-bad)" }}>{res.error}</p>}
      {!form ? <div className="a-card p-6 a-muted">Loading...</div> : (
        <div className="flex flex-col gap-4 pb-1">
          {tab === "branding" && (
            <>
              <Help title="How this works">Pick a picture for each slot. Logos work best as transparent PNG, WebP or SVG. The &ldquo;white&rdquo; logo is shown on dark backgrounds (like the footer). Everything is shrunk and optimised automatically.</Help>
              <Section title="Logos">
                {pick("logoLight", "Logo (for light background)", "Shown in the header. Wide logos look best, about 400x120.", "light", "logos")}
                {pick("logoDark", "Logo (white version)", "Shown on dark areas such as the footer. Use an all-white logo.", "dark", "logos")}
              </Section>
              <Section title="Icon and share image">
                {pick("icon", "Icon / favicon", "Square, at least 192x192 (512x512 is ideal). Shown in the browser tab and on phones.", "light", "icons")}
                {pick("ogImage", "Share image (OG image)", "1200x630. Shown when the site is shared on WhatsApp, Facebook or LinkedIn.", "light", "logos")}
              </Section>
              <section className="a-card p-4">
                <h2 className="a-h2 mb-3">Live preview</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  <Preview bg="#ffffff" fg="#0f172a" logo={form.logoLight.url} name={res.data?.site.name ?? ""} caption="Header (light)" />
                  <Preview bg="#0f2a5c" fg="#ffffff" logo={form.logoDark.url ?? form.logoLight.url} name={res.data?.site.name ?? ""} caption="Footer (dark)" />
                  <div className="flex items-center gap-3 rounded-lg p-3" style={{ border: "1px solid var(--a-border)" }}>
                    <div className="grid h-8 w-8 place-items-center overflow-hidden rounded" style={{ background: "var(--a-surface2)" }}>{form.icon.url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={form.icon.url} alt="" width={24} height={24} /> : <span className="a-muted text-[10px]">icon</span>}</div>
                    <div className="min-w-0"><p className="truncate text-[13px] font-medium">{res.data?.seo.title || res.data?.site.name}</p><p className="a-muted text-[11px]">Browser tab</p></div>
                  </div>
                  <div className="overflow-hidden rounded-lg" style={{ border: "1px solid var(--a-border)" }}>
                    <div className="grid place-items-center" style={{ aspectRatio: "1200 / 630", background: "var(--a-surface2)" }}>{form.ogImage.url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={form.ogImage.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span className="a-muted text-[12px]">No share image</span>}</div>
                    <p className="a-muted p-2 text-[11px]">Link preview</p>
                  </div>
                </div>
              </section>
            </>
          )}

          {tab === "contact" && (
            <>
              <Help title="One head office for all three sites">
                By default all three websites show the Guidance Shiksha head-office details. {ws.key !== "guidance" ? "This site can use its own details instead: change them below, or press the button to copy the head-office details again." : "Change them here and the same details can be copied to the JEE and CUET sites."}
              </Help>
              {ws.key !== "guidance" && res.data?.headOffice && <div><button type="button" className="a-btn" disabled={!editable} onClick={copyHead}>Use Guidance head-office details</button></div>}
              <Section title="Phone, email and WhatsApp" hint="Only two phone numbers and two emails are shown on the website. Indian numbers are saved as +91.">
                {txt("Phone 1", "phone1", { placeholder: "98211 00625", type: "tel" })}
                {txt("Phone 2 (optional)", "phone2", { placeholder: "88262 52305", type: "tel" })}
                {txt("Email 1", "email1", { placeholder: "admission@example.com", type: "email" })}
                {txt("Email 2 (optional)", "email2", { placeholder: "info@example.com", type: "email" })}
                {txt("WhatsApp number", "whatsapp", { hint: "People tap this to chat. Same 10-digit number format.", type: "tel", wide: true })}
              </Section>
              <Section title="Head office and timings">
                <div className="sm:col-span-2"><FormField label="Head-office address">{(id) => <textarea id={id} className="a-textarea" style={{ minHeight: 70 }} disabled={!editable} maxLength={500} value={form.address} onChange={(e) => set({ address: e.target.value })} />}</FormField></div>
                {txt("Working hours", "officeHours", { placeholder: "Mon to Sat, 10 AM to 6 PM", wide: true })}
              </Section>
              <Section title="Google Map" hint="On Google Maps open the place, press Share. Copy the link for the first box. For the map on the page choose Share > Embed a map > Copy HTML and paste it in the second box.">
                {txt("Map link (Share > Copy link)", "mapUrl", { placeholder: "https://maps.app.goo.gl/...", wide: true })}
                <div className="sm:col-span-2"><FormField label="Map embed (paste the iframe code or its link)">{(id) => <textarea id={id} className="a-textarea" style={{ minHeight: 70 }} disabled={!editable} value={form.mapEmbedUrl} onChange={(e) => set({ mapEmbedUrl: e.target.value })} placeholder='<iframe src="https://www.google.com/maps/embed?..."></iframe>' />}</FormField></div>
                <div className="sm:col-span-2"><MapPreview value={form.mapEmbedUrl} /></div>
              </Section>
              <section className="a-card p-4">
                <h2 className="a-h2">Social media links</h2>
                <p className="a-muted mb-3 mt-0.5 text-[12.5px]">Shown in the footer. Leave a link empty to hide it.</p>
                <div className="flex flex-col gap-2">
                  {form.social.map((s: { name: string; url: string }, i: number) => (
                    <div key={i} className="flex flex-wrap gap-2">
                      <select className="a-select" style={{ width: 160 }} disabled={!editable} value={s.name} aria-label="Network" onChange={(e) => set({ social: form.social.map((x: any, j: number) => (j === i ? { ...x, name: e.target.value } : x)) })}>
                        {[...new Set([s.name, ...SOCIAL])].map((n) => <option key={n}>{n}</option>)}
                      </select>
                      <input className="a-input" style={{ flex: "1 1 220px", width: "auto" }} disabled={!editable} placeholder="https://..." value={s.url} aria-label={`${s.name} link`} onChange={(e) => set({ social: form.social.map((x: any, j: number) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                      <button type="button" className="a-btn a-btn-ghost a-btn-danger" disabled={!editable} onClick={() => set({ social: form.social.filter((_: any, j: number) => j !== i) })}>Remove</button>
                    </div>
                  ))}
                  <div><button type="button" className="a-btn" disabled={!editable || form.social.length >= 15} onClick={() => set({ social: [...form.social, { name: SOCIAL.find((n) => !form.social.some((s: any) => s.name === n)) ?? "Facebook", url: "" }] })}>Add a link</button></div>
                </div>
              </section>
            </>
          )}

          {tab === "seo" && (
            <>
              <Section title="Default search appearance" hint="Used for pages that do not have their own title and description.">
                <div className="sm:col-span-2"><FormField label={`Site title (${form.seoTitle.length}/70)`} hint="Shown as the blue link in Google.">{(id) => <input id={id} className="a-input" disabled={!editable} maxLength={70} value={form.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} />}</FormField></div>
                <div className="sm:col-span-2"><FormField label={`Description (${form.seoDescription.length}/200)`} hint="One or two sentences about what students get here.">{(id) => <textarea id={id} className="a-textarea" style={{ minHeight: 80 }} disabled={!editable} maxLength={200} value={form.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} />}</FormField></div>
                <div className="sm:col-span-2"><FormField label="Keywords (comma separated)">{(id) => <input id={id} className="a-input" disabled={!editable} value={form.keywords} onChange={(e) => set({ keywords: e.target.value })} placeholder="ipu admission, btech colleges delhi" />}</FormField></div>
                <div className="sm:col-span-2 rounded-lg p-3" style={{ background: "var(--a-surface2)" }}>
                  <p className="a-muted mb-1 text-[11px]">Google preview</p>
                  <p className="truncate text-[15px]" style={{ color: "#1a0dab" }}>{form.seoTitle || "Your site title"}</p>
                  <p className="truncate text-[12px]" style={{ color: "#188038" }}>{res.data?.site.domain}</p>
                  <p className="text-[12.5px]">{form.seoDescription || "Your description appears here."}</p>
                </div>
              </Section>
              <Section title="Search engine verification" hint="Each search engine gives you a tag like <meta name=&quot;google-site-verification&quot; content=&quot;CODE&quot;>. Paste only CODE.">
                {txt("Google Search Console", "vGoogle")}
                {txt("Bing Webmaster", "vBing")}
                {txt("Yandex", "vYandex")}
                {txt("Pinterest", "vPinterest")}
              </Section>
              <Section title="Analytics and ads tracking" hint="Leave empty to turn a tool off. Tags load on the public website only.">
                {txt("Google Analytics 4 ID", "gaId", { placeholder: "G-XXXXXXXXXX", hint: "Admin > Data streams > Measurement ID" })}
                {txt("Google Tag Manager ID", "gtmId", { placeholder: "GTM-XXXXXXX" })}
                {txt("Meta (Facebook) Pixel ID", "metaPixelId", { placeholder: "15 digit number" })}
              </Section>
              <section className="a-card p-4">
                <div className="flex flex-wrap items-center gap-2"><h2 className="a-h2">Indexing status</h2><Badge tone={res.data?.indexing.effective ? "ok" : "warn"}>{res.data?.indexing.effective ? "Google can index the live site" : "OFF: all pages are noindex"}</Badge></div>
                <p className="mt-2 text-[13px]">
                  {res.data?.indexing.effective
                    ? "Public pages on the real domains can appear in Google."
                    : "Search engines are told NOT to list any page of any site. This is intentional until you launch."}
                </p>
                <ul className="a-muted mt-2 list-disc pl-5 text-[12.5px]">
                  <li>This is controlled by one server setting, <b>ALLOW_INDEXING</b>. It is currently <b>{res.data?.indexing.allowIndexingEnv ? "1 (on)" : "not set (off)"}</b>.</li>
                  <li>To go public: set <b>ALLOW_INDEXING=1</b> in the hosting (Vercel) environment settings of the production deployment, then redeploy.</li>
                  <li>Test links (staging, previews) and the old guidanceshiksha.com host always stay noindex, whatever the setting.</li>
                </ul>
              </section>
            </>
          )}

          <div className="sticky bottom-0 z-30 flex flex-wrap items-center justify-end gap-3 rounded-xl border px-4 py-3" style={{ background: "var(--a-surface)", borderColor: "var(--a-border)", boxShadow: "0 -4px 16px rgb(0 0 0 / .08)" }}>
            {err && <p role="alert" className="mr-auto text-[12.5px]" style={{ color: "var(--a-bad)" }}>{err}</p>}
            {dirty && !err && <span className="a-muted mr-auto text-[12.5px]">You have unsaved changes</span>}
            <button type="button" className="a-btn" disabled={!dirty || saving} onClick={() => { setForm(JSON.parse(orig)); setErr(""); }}>Discard changes</button>
            <button type="button" className="a-btn a-btn-primary" disabled={!editable || !dirty || saving} onClick={() => void save()}>{saving ? "Saving..." : "Save changes"}</button>
          </div>
          {!editable && <p className="a-muted">You can view these settings but your role cannot change them.</p>}
        </div>
      )}
    </>
  );
}

function Preview({ bg, fg, logo, name, caption }: { bg: string; fg: string; logo: string | null; name: string; caption: string }) {
  return (
    <div className="overflow-hidden rounded-lg" style={{ border: "1px solid var(--a-border)" }}>
      <div className="flex h-16 items-center gap-3 px-4" style={{ background: bg, color: fg }}>
        {logo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={logo} alt={`${name} logo`} style={{ maxHeight: 40, maxWidth: 200, objectFit: "contain" }} /> : <span className="font-bold">{name}</span>}
      </div>
      <p className="a-muted p-2 text-[11px]">{caption}</p>
    </div>
  );
}

function MapPreview({ value }: { value: string }) {
  const src = /src\s*=\s*["']([^"']+)["']/i.exec(value)?.[1] ?? value.trim();
  const valid = /^https:\/\/(www\.)?google\.[a-z.]+\/maps/i.test(src);
  if (!value.trim()) return <p className="a-muted text-[12.5px]">The map preview appears here once you paste the embed code.</p>;
  if (!valid) return <p role="alert" className="text-[12.5px]" style={{ color: "var(--a-bad)" }}>This does not look like a Google Maps embed. Use Share &gt; Embed a map.</p>;
  return <iframe title="Map preview" src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="w-full rounded-lg" style={{ height: 240, border: "1px solid var(--a-border)" }} />;
}
