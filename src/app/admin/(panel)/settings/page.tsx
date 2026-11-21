"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type ReactNode } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { api, errMsg, uploadFile, useApi } from "@/components/admin/api";
import { FormField, Icon, PageHeader, Tabs, useToast } from "@/components/admin/ui";
import type { SiteKey } from "@/lib/rbac";

export default function SettingsPage() {
  return <Guard feature="settings"><Settings /></Guard>;
}

type Settings = {
  site: { key: string; name: string; shortName: string; domain: string; tagline: string | null; legalEntity: string | null };
  settings: {
    contact: { phones: string[]; emails: string[]; whatsapp: string; offices: { label: string; address: string }[]; hours?: string };
    countdownDate: string | null; countdownLabel: string | null; countdownText: string | null;
    theme: Record<string, string>; seo: { title: string; description: string; keywords: string[]; ogImage?: string };
    social: { name: string; url: string }[]; analytics: { gaId?: string; gtmId?: string; metaPixelId?: string };
    registrationFeePaise: number | null; enabledFeatures: Record<string, boolean>; extra: Record<string, any>;
  } | null;
};

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="a-card p-4">
      <h2 className="a-h2 mb-3">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
  );
}
const Toggle = ({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className="flex items-start gap-3 sm:col-span-2">
    <input type="checkbox" role="switch" className="a-switch mt-0.5" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span><span className="block font-medium">{label}</span>{hint && <span className="a-muted text-[12.5px]">{hint}</span>}</span>
  </label>
);

const toLocal = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const THEME_KEYS = ["navy", "navyDark", "accent", "accent2", "bg", "blue"] as const;
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function Settings() {
  const { sites, site: scope, can, me, user } = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState<SiteKey>(scope === "all" ? sites[0] : scope);
  const key = scope === "all" ? (sites.includes(tab) ? tab : sites[0]) : scope;
  const res = useApi<Settings>("settings", { site: key });
  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const canEdit = can("settings", "edit");
  const canSeo = can("seo", "edit") || canEdit;

  useEffect(() => {
    const d = res.data;
    if (!d || d.site.key !== key) { setForm(null); return; }
    const s = d.settings;
    setForm({
      name: d.site.name, shortName: d.site.shortName, domain: d.site.domain, tagline: d.site.tagline ?? "", legalEntity: d.site.legalEntity ?? "",
      phones: (s?.contact.phones ?? []).join("\n"), emails: (s?.contact.emails ?? []).join("\n"), whatsapp: s?.contact.whatsapp ?? "", hours: s?.contact.hours ?? "", offices: s?.contact.offices ?? [],
      countdownDate: toLocal(s?.countdownDate), countdownLabel: s?.countdownLabel ?? "", countdownText: s?.countdownText ?? "",
      theme: { navy: "#0f2a5c", navyDark: "#0a1c40", accent: "#e11d48", accent2: "#f59e0b", bg: "#f8fafc", ...(s?.theme ?? {}) },
      seoTitle: s?.seo.title ?? "", seoDescription: s?.seo.description ?? "", keywords: (s?.seo.keywords ?? []).join(", "), ogImage: s?.seo.ogImage ?? "",
      social: s?.social ?? [], gaId: s?.analytics.gaId ?? "", gtmId: s?.analytics.gtmId ?? "", metaPixelId: s?.analytics.metaPixelId ?? "",
      fee: s?.registrationFeePaise == null ? "" : String(s.registrationFeePaise / 100), features: s?.enabledFeatures ?? {}, extra: s?.extra ?? {},
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res.data, key]);

  const set = (p: any) => setForm((f: any) => ({ ...f, ...p }));
  const text = (label: string, k: string, o: { hint?: string; wide?: boolean; disabled?: boolean } = {}) => (
    <div className={o.wide ? "sm:col-span-2" : ""}>
      <FormField label={label} hint={o.hint}>{(id) => <input id={id} className="a-input" disabled={!canEdit || o.disabled} value={form[k] ?? ""} onChange={(e) => set({ [k]: e.target.value })} />}</FormField>
    </div>
  );

  const upload = async (file: File | undefined, k: "logoUrl" | "ogImage") => {
    if (!file) return;
    try {
      const r = await uploadFile(file, { kind: "image", folder: "branding", site: key });
      if (k === "logoUrl") set({ extra: { ...form.extra, logoUrl: r.url } }); else set({ ogImage: r.url });
      toast("Image uploaded: remember to save");
    } catch (e) { toast(errMsg(e)); }
  };

  const save = async () => {
    setSaving(true);
    try {
      const fee = String(form.fee).trim();
      const body: any = {
        name: form.name, shortName: form.shortName, tagline: form.tagline || null, legalEntity: form.legalEntity || null,
        contact: { phones: lines(form.phones), emails: lines(form.emails), whatsapp: form.whatsapp, offices: form.offices.filter((o: any) => o.label || o.address), ...(form.hours ? { hours: form.hours } : {}) },
        countdownDate: form.countdownDate ? new Date(form.countdownDate).toISOString() : null, countdownLabel: form.countdownLabel || null, countdownText: form.countdownText || null,
        theme: form.theme, seo: { title: form.seoTitle, description: form.seoDescription, keywords: form.keywords.split(",").map((x: string) => x.trim()).filter(Boolean), ...(form.ogImage ? { ogImage: form.ogImage } : {}) },
        social: form.social.filter((s: any) => s.name && s.url), analytics: { gaId: form.gaId || undefined, gtmId: form.gtmId || undefined, metaPixelId: form.metaPixelId || undefined },
        registrationFeePaise: fee === "" ? null : Math.round(Number(fee) * 100), enabledFeatures: form.features, extra: form.extra,
      };
      if (user.isSuperAdmin) body.domain = form.domain;
      // users without full settings access only send the parts they may change
      if (!canEdit) for (const k of Object.keys(body)) if (!["contact", "countdownDate", "countdownLabel", "countdownText", "seo"].includes(k)) delete body[k];
      await api("settings", { method: "PATCH", body, query: { site: key } });
      toast(`${me.sites.find((s) => s.key === key)?.name ?? key} settings saved. Public site updated.`);
      void res.reload();
    } catch (e) { toast(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Sites & Branding" subtitle="Per-site identity, contact, countdown, theme, SEO defaults, tracking and feature toggles"
        actions={(canEdit || canSeo) && form && <button type="button" className="a-btn a-btn-primary" disabled={saving} onClick={() => void save()}>{saving ? "Saving..." : "Save changes"}</button>} />
      {scope === "all" && sites.length > 1 && <div className="mb-4"><Tabs label="Site" tabs={me.sites.map((s) => ({ key: s.key, label: s.name }))} value={key} onChange={setTab} /></div>}
      {res.error && <p role="alert" style={{ color: "var(--a-bad)" }}>{res.error}</p>}
      {!form && !res.error && <p className="a-muted">Loading...</p>}
      {form && (
        <div className="flex flex-col gap-4">
          <Card title="Identity">
            {text("Site name", "name")}{text("Short name", "shortName")}
            {text("Primary domain", "domain", { hint: user.isSuperAdmin ? "Used for host-based routing and canonical URLs" : "Only a Super Admin can change the domain", disabled: !user.isSuperAdmin })}
            {text("Legal entity", "legalEntity")}
            {text("Tagline", "tagline", { wide: true })}
            <div className="sm:col-span-2">
              <div className="a-label mb-1">Logo</div>
              <div className="flex flex-wrap items-center gap-3">
                {form.extra.logoUrl ? <img src={form.extra.logoUrl} alt="Site logo" className="h-14 max-w-[160px] rounded-xl border object-contain p-1" style={{ borderColor: "var(--a-border)" }} />
                  : <span className="grid h-14 w-14 place-items-center rounded-xl text-lg font-bold" style={{ background: form.theme.navy, color: "#fff" }}>{form.shortName?.slice(0, 3)}</span>}
                <label className="a-btn" style={canEdit ? undefined : { opacity: 0.45 }}><Icon name="upload" size={16} />Upload logo<input type="file" accept="image/png,image/jpeg,image/webp" className="a-sr" disabled={!canEdit} onChange={(e) => void upload(e.target.files?.[0], "logoUrl")} /></label>
                {form.extra.logoUrl && canEdit && <button type="button" className="a-btn a-btn-ghost" onClick={() => set({ extra: { ...form.extra, logoUrl: undefined } })}>Remove</button>}
                <span className="a-muted text-[12px]">PNG, JPG or WebP up to 4 MB</span>
              </div>
            </div>
          </Card>
          <Card title="Contact info">
            <FormField label="Phone numbers (one per line)">{(id) => <textarea id={id} className="a-textarea" disabled={!canEdit && !can("content", "edit")} value={form.phones} onChange={(e) => set({ phones: e.target.value })} />}</FormField>
            <FormField label="E-mails (one per line)">{(id) => <textarea id={id} className="a-textarea" disabled={!canEdit && !can("content", "edit")} value={form.emails} onChange={(e) => set({ emails: e.target.value })} />}</FormField>
            <FormField label="WhatsApp number" hint="With country code, e.g. 919876543210">{(id) => <input id={id} className="a-input" disabled={!canEdit && !can("content", "edit")} value={form.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} />}</FormField>
            {text("Working hours", "hours")}
            <div className="sm:col-span-2">
              <div className="mb-1 flex items-center justify-between"><span className="a-label">Offices</span>{canEdit && <button type="button" className="a-btn a-btn-sm" onClick={() => set({ offices: [...form.offices, { label: "", address: "" }] })}><Icon name="plus" size={14} />Add office</button>}</div>
              <div className="flex flex-col gap-2">{form.offices.map((o: any, i: number) => (
                <div key={i} className="grid grid-cols-[160px_1fr_auto] gap-1.5 max-sm:grid-cols-1">
                  <input className="a-input" aria-label="Office label" placeholder="Label" disabled={!canEdit} value={o.label} onChange={(e) => set({ offices: form.offices.map((x: any, j: number) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                  <input className="a-input" aria-label="Office address" placeholder="Address" disabled={!canEdit} value={o.address} onChange={(e) => set({ offices: form.offices.map((x: any, j: number) => (j === i ? { ...x, address: e.target.value } : x)) })} />
                  {canEdit && <button type="button" className="a-btn a-btn-sm a-btn-icon a-btn-ghost" aria-label="Remove office" onClick={() => set({ offices: form.offices.filter((_: any, j: number) => j !== i) })}><Icon name="close" size={14} /></button>}
                </div>))}</div>
            </div>
          </Card>
          <Card title="Home countdown">
            <FormField label="Deadline date and time">{(id) => <input id={id} className="a-input" type="datetime-local" disabled={!canEdit && !can("content", "edit")} value={form.countdownDate} onChange={(e) => set({ countdownDate: e.target.value })} />}</FormField>
            <FormField label="Label">{(id) => <input id={id} className="a-input" disabled={!canEdit && !can("content", "edit")} value={form.countdownLabel} onChange={(e) => set({ countdownLabel: e.target.value })} placeholder="Last date to apply" />}</FormField>
            <div className="sm:col-span-2"><FormField label="Extra text">{(id) => <input id={id} className="a-input" disabled={!canEdit && !can("content", "edit")} value={form.countdownText} onChange={(e) => set({ countdownText: e.target.value })} />}</FormField></div>
          </Card>
          <Card title="Colour tokens">
            {THEME_KEYS.map((c) => (
              <FormField key={c} label={c}>{(id) => (
                <div className="flex items-center gap-2">
                  <input id={id} type="color" className="h-9 w-12 cursor-pointer rounded border p-0.5" style={{ borderColor: "var(--a-border)", background: "var(--a-surface)" }} disabled={!canEdit} value={/^#[0-9a-f]{6}$/i.test(form.theme[c] ?? "") ? form.theme[c] : "#000000"} onChange={(e) => set({ theme: { ...form.theme, [c]: e.target.value } })} />
                  <input className="a-input" aria-label={`${c} hex`} disabled={!canEdit} value={form.theme[c] ?? ""} onChange={(e) => set({ theme: { ...form.theme, [c]: e.target.value } })} />
                </div>
              )}</FormField>
            ))}
          </Card>
          <Card title="Registration fee">
            <FormField label="Registration fee (INR)" hint="Leave empty to show &ldquo;To be announced&rdquo; and block online payment.">{(id) => <input id={id} className="a-input" inputMode="decimal" disabled={!canEdit} value={form.fee} onChange={(e) => set({ fee: e.target.value })} placeholder="To be announced" />}</FormField>
          </Card>
          <Card title="SEO defaults">
            <div className="sm:col-span-2"><FormField label={`Default title (${form.seoTitle.length}/60)`}>{(id) => <input id={id} className="a-input" disabled={!canSeo} value={form.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} />}</FormField></div>
            <div className="sm:col-span-2"><FormField label={`Default meta description (${form.seoDescription.length}/160)`}>{(id) => <textarea id={id} className="a-textarea" disabled={!canSeo} value={form.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} />}</FormField></div>
            <div className="sm:col-span-2"><FormField label="Keywords (comma separated)">{(id) => <input id={id} className="a-input" disabled={!canSeo} value={form.keywords} onChange={(e) => set({ keywords: e.target.value })} />}</FormField></div>
            <div className="sm:col-span-2">
              <div className="a-label mb-1">Default share image</div>
              <div className="flex flex-wrap items-center gap-3">
                {form.ogImage && <img src={form.ogImage} alt="" className="h-14 rounded-lg border object-contain" style={{ borderColor: "var(--a-border)" }} />}
                <label className="a-btn" style={canSeo ? undefined : { opacity: 0.45 }}><Icon name="upload" size={16} />Upload<input type="file" accept="image/png,image/jpeg,image/webp" className="a-sr" disabled={!canSeo} onChange={(e) => void upload(e.target.files?.[0], "ogImage")} /></label>
              </div>
            </div>
            <Toggle label="Allow search engines to index (robots.txt)" hint={form.extra.noindex ? "robots.txt disallows all crawlers (use for staging)" : "robots.txt allows crawling"} checked={!form.extra.noindex} disabled={!canEdit} onChange={(v) => set({ extra: { ...form.extra, noindex: !v } })} />
          </Card>
          <Card title="Social links">
            <div className="flex flex-col gap-2 sm:col-span-2">
              {form.social.map((s: any, i: number) => (
                <div key={i} className="grid grid-cols-[140px_1fr_auto] gap-1.5 max-sm:grid-cols-1">
                  <input className="a-input" aria-label="Network" placeholder="Network" disabled={!canEdit} value={s.name} onChange={(e) => set({ social: form.social.map((x: any, j: number) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                  <input className="a-input" aria-label="URL" placeholder="https://..." disabled={!canEdit} value={s.url} onChange={(e) => set({ social: form.social.map((x: any, j: number) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                  {canEdit && <button type="button" className="a-btn a-btn-sm a-btn-icon a-btn-ghost" aria-label="Remove link" onClick={() => set({ social: form.social.filter((_: any, j: number) => j !== i) })}><Icon name="close" size={14} /></button>}
                </div>
              ))}
              {canEdit && <button type="button" className="a-btn a-btn-sm self-start" onClick={() => set({ social: [...form.social, { name: "", url: "" }] })}><Icon name="plus" size={14} />Add link</button>}
            </div>
          </Card>
          <Card title="Analytics & tracking">
            {text("Google Analytics 4 ID", "gaId")}{text("Google Tag Manager ID", "gtmId")}{text("Meta Pixel ID", "metaPixelId")}
          </Card>
          <Card title="Feature toggles">
            {Object.keys(form.features).length === 0 && <p className="a-muted sm:col-span-2">No toggles yet. Add one below (for example registration, payments, mocktest).</p>}
            {Object.entries(form.features as Record<string, boolean>).map(([k, v]) => (
              <Toggle key={k} label={k} checked={v} disabled={!canEdit} onChange={(on) => set({ features: { ...form.features, [k]: on } })} />
            ))}
            {canEdit && <AddToggle onAdd={(k) => set({ features: { ...form.features, [k]: true } })} />}
          </Card>
        </div>
      )}
      {!canEdit && form && <p className="a-muted mt-3">{canSeo || can("content", "edit") ? "You can change contact, countdown and SEO only." : "Read-only: your role cannot edit settings."}</p>}
    </>
  );
}

function AddToggle({ onAdd }: { onAdd: (k: string) => void }) {
  const [v, setV] = useState("");
  return (
    <div className="flex gap-2 sm:col-span-2">
      <input className="a-input" aria-label="New toggle name" placeholder="new_feature_key" value={v} onChange={(e) => setV(e.target.value.replace(/[^a-z0-9_]/gi, "_"))} />
      <button type="button" className="a-btn" disabled={!v} onClick={() => { onAdd(v); setV(""); }}>Add toggle</button>
    </div>
  );
}
