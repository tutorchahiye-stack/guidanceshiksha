"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type FormEvent, type ReactNode } from "react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { LeadBadge, SiteBadge } from "@/components/admin/badges";
import { api, errMsg, openAdminUrl, uploadFile, useApi } from "@/components/admin/api";
import { Drawer, Icon, fmtDateTime, label, timeAgo, useToast, type IconName } from "@/components/admin/ui";
import { canQuick, type QuickAction, type SiteKey } from "@/lib/rbac";

type F = { name: string; label: string; type?: "text" | "textarea" | "date" | "datetime-local" | "url" | "select" | "checkbox" | "file" | "number" | "tel"; options?: string[]; req?: boolean; hint?: string; def?: string | boolean; accept?: string };
type Card = { id: QuickAction; title: string; hint: string; icon: IconName; fields?: F[] };

const CARDS: Card[] = [
  { id: "notice", title: "Post a notice", hint: "Admission or IPU notice on the website", icon: "bell", fields: [
    { name: "title", label: "Title", req: true }, { name: "category", label: "Category", type: "select", options: ["Admission", "IPU"], req: true },
    { name: "date", label: "Date", type: "date", req: true }, { name: "link", label: "Link (optional)", type: "url" }, { name: "pin", label: "Pin to home page", type: "checkbox" }] },
  { id: "news", title: "Add blog post", hint: "Short post with a picture", icon: "content", fields: [
    { name: "title", label: "Title", req: true }, { name: "text", label: "Short text", type: "textarea", req: true },
    { name: "image", label: "Image", type: "file", accept: "image/png,image/jpeg,image/webp" }, { name: "publish", label: "Publish now (untick to save as draft)", type: "checkbox", def: true }] },
  { id: "countdown", title: "Change countdown", hint: "Deadline date and label", icon: "bell", fields: [
    { name: "label", label: "Label (e.g. Last date to apply)", req: true }, { name: "when", label: "Date and time", type: "datetime-local", req: true }] },
  { id: "banner", title: "Update banner", hint: "Home page big picture slide", icon: "eye", fields: [
    { name: "image", label: "Desktop image (1920 x 600 px)", type: "file", accept: "image/png,image/jpeg,image/webp", hint: "Wide picture shown on computers and tablets. Recommended 1920 x 600 px, up to 4 MB." },
    { name: "mobileImage", label: "Mobile image (800 x 1000 px)", type: "file", accept: "image/png,image/jpeg,image/webp", hint: "Tall picture shown on phones. Recommended 800 x 1000 px. If left out, the desktop image is used." },
    { name: "alt", label: "Image description (alt text)", def: "" }, { name: "link", label: "Link", type: "text", req: true, def: "/registration" }, { name: "cta", label: "Button text", req: true, def: "Apply Now" },
    { name: "order", label: "Slide order", type: "number", def: "1" }, { name: "from", label: "Show from (optional)", type: "datetime-local" }, { name: "until", label: "Show until (optional)", type: "datetime-local" },
    { name: "on", label: "Show this slide", type: "checkbox", def: true }] },
  { id: "download", title: "Add a download", hint: "Brochure, form or PDF", icon: "download", fields: [
    { name: "title", label: "Title", req: true }, { name: "file", label: "File (PDF or image, up to 4 MB)", type: "file", req: true, accept: "application/pdf,image/png,image/jpeg" }] },
  { id: "faq", title: "Add / edit FAQ", hint: "Question and answer", icon: "edit", fields: [
    { name: "question", label: "Question", req: true }, { name: "answer", label: "Answer", type: "textarea", req: true }] },
  { id: "review", title: "Add testimonial", hint: "Student review", icon: "students", fields: [
    { name: "name", label: "Student name", req: true }, { name: "course", label: "Course / college" },
    { name: "rating", label: "Rating", type: "select", options: ["5", "4", "3"], def: "5" }, { name: "text", label: "Review", type: "textarea", req: true }] },
  { id: "contact", title: "Change phone / WhatsApp", hint: "Numbers shown on the website", icon: "link", fields: [
    { name: "phone", label: "Phone number", type: "tel", req: true }, { name: "whatsapp", label: "WhatsApp number", type: "tel", req: true, hint: "With country code, e.g. 919876543210" }] },
];

const digits = (s: string) => s.replace(/\D/g, "");
const waLink = (p: string) => { const d = digits(p); return `https://wa.me/${d.length === 10 ? "91" + d : d}`; };
const LEAD_STATUSES = ["new", "contacted", "interested", "follow_up", "converted", "not_interested", "invalid"] as const;
const todayIso = () => new Date().toISOString().slice(0, 10);
const toLocalInput = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

type LeadRow = { id: string; siteKey: string; name: string; mobile: string; course: string | null; status: string; createdAt: string };
type Change = { id: string; at: string; siteKey: string | null; text: string };
type College = { id: string; name: string; featured: boolean; hidden: boolean };
type SettingsRes = { settings: { contact: { phones: string[]; emails: string[]; whatsapp: string; offices: { label: string; address: string }[]; hours?: string }; countdownDate: string | null; countdownLabel: string | null } | null };

export function QuickUpdates({ full = false }: { full?: boolean }) {
  const { site, me, can, canAt } = useAdmin();
  const toast = useToast();
  const [open, setOpen] = useState<QuickAction | null>(null);
  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [formSite, setFormSite] = useState<string>("");
  const [college, setCollege] = useState("");
  const [flag, setFlag] = useState<"featured" | "hidden" | "normal">("normal");
  const [prefill, setPrefill] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const siteParam = site === "all" ? undefined : site;
  const showLeads = can("leads", "view");
  const showContent = can("content", "view");
  const showColleges = can("colleges", "view");
  const today = useApi<LeadRow[]>(showLeads ? "leads" : null, { site: siteParam, from: todayIso(), pageSize: full ? 20 : 6, sort: "createdAt", order: "desc" });
  const latest = useApi<LeadRow[]>(showLeads && today.meta && today.meta.total === 0 ? "leads" : null, { site: siteParam, pageSize: full ? 20 : 6, sort: "createdAt", order: "desc" });
  const changes = useApi<Change[]>("recent", { site: siteParam });
  const colleges = useApi<College[]>(open === "college" ? "directory/colleges" : null, { pageSize: 100, sort: "name", order: "asc" });

  const writable: { key: string; name: string }[] = me.sites.filter((s) => canAt(s.key as SiteKey, "content", "edit"));
  const canAll = me.sites.length > 1 && writable.length === me.sites.length;
  const defSite = site !== "all" ? site : writable[0]?.key ?? me.sites[0]?.key ?? "";
  const leads = today.meta?.total ? (today.data ?? []) : (latest.data ?? today.data ?? []);
  const leadsToday = today.meta?.total ?? 0;

  const card = CARDS.find((c) => c.id === open);
  const close = () => { setOpen(null); setFiles({}); setErr(""); setPrefill({}); };
  const start = async (id: QuickAction) => {
    if (!canQuick(me, defSite as SiteKey, id)) { toast("Your role can view this but not change it."); return; }
    setFormSite(defSite); setOpen(id); setFiles({}); setErr(""); setPrefill({});
    if (id === "countdown" || id === "contact") {
      try {
        const s = (await api<SettingsRes>("settings", { query: { site: defSite } })).data.settings;
        if (id === "countdown") setPrefill({ label: s?.countdownLabel ?? "", when: toLocalInput(s?.countdownDate) });
        else setPrefill({ phone: s?.contact.phones[0] ?? "", whatsapp: s?.contact.whatsapp ?? "" });
      } catch { /* optional prefill */ }
    }
  };
  const changeSite = async (k: string) => {
    setFormSite(k);
    if (open === "countdown" || open === "contact") {
      try {
        const s = (await api<SettingsRes>("settings", { query: { site: k } })).data.settings;
        setPrefill(open === "countdown" ? { label: s?.countdownLabel ?? "", when: toLocalInput(s?.countdownDate) } : { phone: s?.contact.phones[0] ?? "", whatsapp: s?.contact.whatsapp ?? "" });
      } catch { /* ignore */ }
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!open) return;
    setBusy(true); setErr("");
    try {
      const fd = new FormData(e.currentTarget);
      const v = (n: string) => String(fd.get(n) ?? "").trim();
      const on = (n: string) => !!fd.get(n);
      const siteKey = formSite;
      const upSite = siteKey && siteKey !== "all" ? siteKey : undefined;
      let msg = "";
      if (open === "college") {
        if (!college) throw new Error("Choose a college.");
        await api(`directory/colleges/${college}`, { method: "PATCH", body: { featured: flag === "featured", hidden: flag === "hidden" } });
        msg = "College setting saved";
      } else if (open === "notice") {
        const ipu = v("category") === "IPU";
        await api("content/notices", { body: { siteKey, title: v("title"), category: "Admission", source: ipu ? "IPU" : "Guidance", url: v("link") || "/notices", pinned: on("pin"), status: "published", publishedAt: new Date(v("date") + "T00:00:00").toISOString() } });
        msg = `Notice posted${on("pin") ? " and pinned" : ""}`;
      } else if (open === "news") {
        const img = files.image ? await uploadFile(files.image, { kind: "image", folder: "news", site: upSite }) : null;
        await api("content/posts", { body: { siteKey, type: "news", title: v("title"), excerpt: v("text").slice(0, 300), body: [{ p: v("text").split(/\n{2,}/).map((x) => x.trim()).filter(Boolean) }], status: on("publish") ? "published" : "draft", ...(img ? { ogImage: img.url } : {}) } });
        msg = on("publish") ? "News published" : "News saved as draft";
      } else if (open === "countdown") {
        if (siteKey === "all") throw new Error("Pick one site for the countdown.");
        await api("settings", { method: "PATCH", query: { site: siteKey }, body: { countdownLabel: v("label"), countdownDate: new Date(v("when")).toISOString() } });
        msg = "Countdown updated";
      } else if (open === "banner") {
        const img = files.image ? await uploadFile(files.image, { kind: "image", folder: "banners", site: upSite }) : null;
        const mob = files.mobileImage ? await uploadFile(files.mobileImage, { kind: "image", folder: "banners", site: upSite }) : null;
        const when = (n: string) => (v(n) ? new Date(v(n)).toISOString() : null);
        await api("content/banners", { body: { siteKey, alt: v("alt") || (v("cta") ? `${v("cta")} banner` : "Banner"), href: v("link"), cta: v("cta"), sortOrder: Number(v("order")) || 1, active: on("on"), imageUrl: img?.url ?? null, imageKey: img?.key ?? null, mobileImageUrl: mob?.url ?? null, mobileImageKey: mob?.key ?? null, tone: img ? null : "navy", startsAt: when("from"), endsAt: when("until") } });
        msg = `Banner slide ${v("order") || 1} ${on("on") ? "turned on" : "saved (off)"}`;
      } else if (open === "download") {
        if (!files.file) throw new Error("Choose a file.");
        const up = await uploadFile(files.file, { kind: "file", folder: "downloads", site: upSite });
        await api("content/downloads", { body: { siteKey, title: v("title"), url: up.url, storageKey: up.key, storageBucket: "public-assets", sizeLabel: up.sizeLabel, fileType: up.fileType, leadGated: false, published: true } });
        msg = "Download added";
      } else if (open === "faq") {
        await api("content/faqs", { body: { siteKey, category: "General", question: v("question"), answer: v("answer"), published: true } });
        msg = "FAQ saved";
      } else if (open === "review") {
        await api("content/testimonials", { body: { siteKey, name: v("name"), role: v("course") || null, text: v("text"), rating: Number(v("rating")) || 5, published: true } });
        msg = `Review from ${v("name")} added`;
      } else if (open === "contact") {
        if (siteKey === "all") throw new Error("Pick one site for the contact numbers.");
        const cur = (await api<SettingsRes>("settings", { query: { site: siteKey } })).data.settings?.contact ?? { phones: [], emails: [], whatsapp: "", offices: [] };
        await api("settings", { method: "PATCH", query: { site: siteKey }, body: { contact: { ...cur, phones: [v("phone"), ...cur.phones.slice(1)], whatsapp: digits(v("whatsapp")) } } });
        msg = "Contact numbers updated";
      }
      toast(`${msg}. Live on the website.`);
      close();
      changes.reload();
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  const setStatus = async (l: LeadRow, status: string) => {
    try { await api(`leads/${l.id}`, { method: "PATCH", body: { status } }); toast(`${l.name}: ${label(status)}`); today.reload(); latest.reload(); changes.reload(); } catch (e) { toast(errMsg(e)); }
  };
  const logCall = (l: LeadRow, channel: "call" | "whatsapp") => { if (can("leads", "create")) void api(`leads/${l.id}/notes`, { body: { body: channel === "call" ? "Called the lead" : "Opened WhatsApp chat", kind: "call", channel } }).catch(() => undefined); };

  const renderField = (f: F): ReactNode => {
    const id = `qf-${f.name}`;
    const pre = prefill[f.name];
    const dv = pre !== undefined ? pre : f.def;
    const k = `${open}-${f.name}-${formSite}-${pre ?? ""}`;
    let ctl: ReactNode;
    if (f.type === "textarea") ctl = <textarea key={k} id={id} name={f.name} className="a-textarea" required={f.req} defaultValue={String(dv ?? "")} />;
    else if (f.type === "select") ctl = <select key={k} id={id} name={f.name} className="a-select" required={f.req} defaultValue={String(dv ?? f.options?.[0] ?? "")}>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>;
    else if (f.type === "checkbox") return (
      <label key={f.name} className="flex min-h-[40px] items-center gap-2.5 text-[13.5px]"><input type="checkbox" name={f.name} className="a-check" defaultChecked={!!dv} />{f.label}</label>
    );
    else if (f.type === "file") ctl = (
      <label className="a-btn w-full justify-start" style={{ minHeight: 44 }}>
        <Icon name="upload" size={16} /><span className="truncate">{files[f.name]?.name || "Choose file"}</span>
        <input id={id} type="file" hidden accept={f.accept} required={f.req && !files[f.name]} onChange={(e) => setFiles((s) => ({ ...s, [f.name]: e.target.files?.[0] }))} />
      </label>
    );
    else ctl = <input key={k} id={id} name={f.name} type={f.type ?? "text"} className="a-input" required={f.req} defaultValue={String(dv ?? "")} min={f.type === "number" ? 1 : undefined} inputMode={f.type === "tel" ? "tel" : undefined} />;
    const pf = f.type === "file" ? files[f.name] : undefined;
    const preview = pf && pf.type.startsWith("image/") ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={URL.createObjectURL(pf)} alt={`Preview of ${f.label}`} className="max-h-40 w-auto max-w-full self-start rounded-lg border object-contain" style={{ borderColor: "var(--a-border)" }} />
    ) : null;
    return (
      <div key={f.name} className="flex min-w-0 flex-col gap-1">
        <label htmlFor={id} className="a-label">{f.label}</label>{ctl}{preview}{f.hint && <p className="a-muted text-[12px]">{f.hint}</p>}
      </div>
    );
  };

  const tile = (id: QuickAction, title: string, hint: string, icon: IconName) => {
    const ok = canQuick(me, defSite as SiteKey, id);
    return (
      <button key={id} type="button" onClick={() => void start(id)} className="a-card a-action" style={{ opacity: ok ? 1 : 0.6 }} aria-label={`${title}: ${hint}`}>
        <span className="grid h-11 w-11 flex-none place-items-center rounded-xl" style={{ background: "var(--a-accent-soft)", color: "var(--a-accent)" }}><Icon name={icon} size={22} /></span>
        <span className="min-w-0"><span className="block font-semibold">{title}</span><span className="a-muted block text-[12.5px]">{hint}</span></span>
      </button>
    );
  };

  const siteChoices = open === "countdown" || open === "contact" ? writable : writable;
  const allowAllSites = canAll && open !== "countdown" && open !== "contact" && open !== "college";

  return (
    <section aria-label="Quick Updates" className="mb-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          {!full && <h2 className="a-h1">Quick Updates</h2>}
          <p className="a-muted">Pick what you want to change. Each takes one or two clicks and goes live on the website straight away.</p>
        </div>
        {showLeads && <a className="a-btn a-btn-primary" href="/admin/leads"><Icon name="leads" size={16} />View new leads</a>}
        {showLeads && can("leads", "export") && <button type="button" className="a-btn" onClick={() => { openAdminUrl("leads/export", { site: siteParam }, true); toast("Preparing leads CSV..."); }}><Icon name="download" size={16} />Export leads (CSV)</button>}
      </div>

      {(showContent || showColleges) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {showContent && CARDS.map((c) => tile(c.id, c.title, c.hint, c.icon))}
          {showColleges && tile("college", "Feature a college", "Show or hide a college on home", "college")}
        </div>
      )}

      <div className={`mt-4 grid gap-4 ${showLeads ? "lg:grid-cols-3" : ""}`}>
        {showLeads && (
          <div className="a-card min-w-0 lg:col-span-2" aria-label="New leads">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 pb-2">
              <h3 className="a-h2">{leadsToday ? "Today’s new leads" : "Latest leads"} <span className="a-muted font-normal">({leadsToday} today)</span></h3>
            </div>
            {leads.length === 0 && <p className="a-muted px-4 pb-4">{today.loading ? "Loading..." : "No leads yet."}</p>}
            <ul className="m-0 list-none p-0">
              {leads.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t px-4 py-2.5" style={{ borderColor: "var(--a-border)" }}>
                  <div className="min-w-0 flex-1 basis-44">
                    <p className="truncate font-semibold">{l.name}</p>
                    <p className="a-muted truncate text-[12.5px]">{l.mobile} - {l.course || "Enquiry"} - {fmtDateTime(l.createdAt)}</p>
                  </div>
                  <SiteBadge site={l.siteKey} />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a className="a-btn a-btn-sm" href={`tel:${digits(l.mobile)}`} onClick={() => logCall(l, "call")}>Call</a>
                    <a className="a-btn a-btn-sm" href={waLink(l.mobile)} target="_blank" rel="noreferrer" onClick={() => logCall(l, "whatsapp")}>WhatsApp</a>
                    {can("leads", "edit") ? (
                      <select className="a-select" style={{ width: "auto", minHeight: 30, fontSize: 12 }} aria-label={`Status for ${l.name}`} value={l.status} onChange={(e) => void setStatus(l, e.target.value)}>
                        {[...new Set([l.status, ...LEAD_STATUSES])].map((s) => <option key={s} value={s}>{label(s)}</option>)}
                      </select>
                    ) : <LeadBadge s={l.status} />}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="a-card min-w-0 p-4" aria-label="Recent changes">
          <h3 className="a-h2 mb-2">Recent changes</h3>
          {(changes.data ?? []).length === 0 ? <p className="a-muted">Nothing changed yet. Use a card above.</p> : (
            <ul className="m-0 list-none p-0">
              {(changes.data ?? []).slice(0, full ? 15 : 6).map((c) => (
                <li key={c.id} className="flex items-start gap-2 border-t py-2 first:border-t-0" style={{ borderColor: "var(--a-border)" }}>
                  <SiteBadge site={c.siteKey} />
                  <span className="min-w-0 flex-1 break-words text-[13px]">{c.text}</span>
                  <span className="a-muted flex-none text-[11.5px]">{timeAgo(c.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Drawer open={!!open} onClose={close} title={open === "college" ? "College on Home" : card?.title ?? ""} subtitle="Saved to the database and published to the website"
        footer={<><button type="button" className="a-btn" onClick={close}>Cancel</button><button type="submit" form="quick-form" className="a-btn a-btn-primary" disabled={busy}>{busy ? "Saving..." : "Save"}</button></>}>
        <form id="quick-form" onSubmit={(e) => void submit(e)} className="flex flex-col gap-3.5" key={open ?? "none"}>
          {open !== "college" && (
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="qf-site" className="a-label">Site</label>
              <select id="qf-site" className="a-select" value={formSite} onChange={(e) => void changeSite(e.target.value)}>
                {siteChoices.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
                {allowAllSites && <option value="all">All sites</option>}
              </select>
            </div>
          )}
          {open === "college" ? (
            <>
              <div className="flex flex-col gap-1">
                <label htmlFor="qf-col" className="a-label">College</label>
                <select id="qf-col" className="a-select" value={college} onChange={(e) => { setCollege(e.target.value); const c = (colleges.data ?? []).find((x) => x.id === e.target.value); setFlag(c?.hidden ? "hidden" : c?.featured ? "featured" : "normal"); }}>
                  <option value="">{colleges.loading ? "Loading..." : "Choose a college..."}</option>
                  {(colleges.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div role="radiogroup" aria-label="Show on home" className="flex flex-col gap-1.5">
                {([["featured", "Featured on home page"], ["normal", "Normal"], ["hidden", "Hide from website"]] as const).map(([v, t]) => (
                  <label key={v} className="flex min-h-[40px] items-center gap-2.5 text-[13.5px]"><input type="radio" name="flag" className="a-check" checked={flag === v} onChange={() => setFlag(v)} />{t}</label>
                ))}
              </div>
            </>
          ) : card?.fields?.map(renderField)}
          {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
        </form>
      </Drawer>
    </section>
  );
}
