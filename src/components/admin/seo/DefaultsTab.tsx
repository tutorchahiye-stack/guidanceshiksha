"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { api, errMsg, useApi } from "../api";
import { MediaPicker } from "../media/MediaPicker";
import { Alert, Button, Card, FormRow, Skeleton, Switch, useToast } from "../ui";

type D = { site: { key: string; name: string; domain: string; indexingMaster: boolean; prodDomain: boolean }; defaults: { titleTemplate: string; ogImage?: string; robotsDisallow: string[]; ldOff: string[] }; siteSeo: { title: string; description: string; keywords: string[]; ogImage: string | null }; counts: { pages: number; redirects: number } };

const LD: { key: string; label: string; hint: string }[] = [
  { key: "Organization", label: "Organisation (name, logo, contact)", hint: "Home page. Powers the Google knowledge panel." },
  { key: "WebSite", label: "Website search box", hint: "Lets Google show a search box under your result." },
  { key: "BreadcrumbList", label: "Breadcrumbs", hint: "Shows Home > Colleges > Name in the result." },
  { key: "FAQPage", label: "FAQ", hint: "Questions and answers under the result where the page has an FAQ." },
  { key: "Article", label: "Articles (news and blog)", hint: "Headline, date and image for posts." },
  { key: "CollegeOrUniversity", label: "College details", hint: "Name, address and links for college pages." },
  { key: "Course", label: "Courses", hint: "Course pages and course lists." },
  { key: "Event", label: "Exam dates (events)", hint: "Only output when a real date is set." },
  { key: "ItemList", label: "Lists of colleges / courses", hint: "Ordered lists on listing pages." },
];

export function DefaultsTab({ site, canEdit }: { site: string; canEdit: boolean }) {
  const toast = useToast();
  const L = useApi<D>("seo", { site });
  const [f, setF] = useState<{ titleTemplate: string; ogImage: string; robots: string; ldOff: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { if (L.data) setF({ titleTemplate: L.data.defaults.titleTemplate, ogImage: L.data.defaults.ogImage ?? "", robots: L.data.defaults.robotsDisallow.join("\n"), ldOff: L.data.defaults.ldOff }); }, [L.data]);
  if (!L.data || !f) return L.error ? <p role="alert" style={{ color: "var(--a-bad)" }}>{L.error}</p> : <Skeleton rows={6} />;
  const d = L.data;
  const save = async () => {
    setBusy(true); setErr("");
    try {
      await api("seo", { method: "PATCH", query: { site }, body: { titleTemplate: f.titleTemplate, ogImage: f.ogImage, robotsDisallow: f.robots.split("\n").map((x) => x.trim()).filter(Boolean), ldOff: f.ldOff } });
      toast("Saved. Live on the website now."); L.reload();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const sample = f.titleTemplate.includes("%s") ? f.titleTemplate.replace("%s", "BBA Admission 2026").replace(/\{site\}/gi, d.site.name) : `BBA Admission 2026 | ${d.site.name}`;
  const dis = !canEdit;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        <Card title="Site-wide defaults" description={`Applies to every page of ${d.site.name} that has no custom title.`}>
          <div className="flex flex-col gap-3">
            {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
            <FormRow label="Title template" help="Use %s for the page title and {site} for the site name. Blank = the built-in rule (adds the site name).">{(id) => <input id={id} className="a-input" disabled={dis} value={f.titleTemplate} placeholder="%s | {site}" onChange={(e) => setF({ ...f, titleTemplate: e.target.value })} />}</FormRow>
            <p className="a-muted text-[13px]">Example result: <b>{sample}</b></p>
            <MediaPicker label="Default share image" accept="image" folder="seo" site={site} value={f.ogImage || d.siteSeo.ogImage} disabled={dis} onChange={(a) => setF({ ...f, ogImage: a?.url ?? "" })} help="Used on pages without their own image (college, exam and news pages keep their automatic cards)." />
            <FormRow label="Hide extra paths from search robots" help="One per line, each starting with /. Added to robots.txt as Disallow rules.">{(id) => <textarea id={id} className="a-textarea" rows={4} disabled={dis} value={f.robots} placeholder={"/internal-page\n/test/"} onChange={(e) => setF({ ...f, robots: e.target.value })} />}</FormRow>
            {canEdit && <div><Button variant="primary" loading={busy} onClick={() => void save()}>Save defaults</Button></div>}
          </div>
        </Card>
        <Card title="Already managed elsewhere" description="So nothing is set twice.">
          <ul className="flex flex-col gap-1.5 text-[13.5px]">
            <li><b>Site title, description, keywords, search-engine verification, Google Analytics:</b> <a className="underline" href="/admin/site/seo">Site &gt; SEO and tracking</a>. Now: &quot;{d.siteSeo.title}&quot;</li>
            <li><b>Logos and favicon:</b> <a className="underline" href="/admin/site">Site &gt; Branding</a></li>
            <li><b>Blog, news and notices SEO:</b> inside each post, on its SEO tab.</li>
          </ul>
        </Card>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Card title="Structured data (rich results)" description="Switch off a type only if Google shows something wrong. All are on by default.">
          <div className="flex flex-col gap-2.5">
            {LD.map((t) => <Switch key={t.key} label={t.label} help={t.hint} disabled={dis} checked={!f.ldOff.includes(t.key)} onChange={(on) => setF({ ...f, ldOff: on ? f.ldOff.filter((x) => x !== t.key) : [...f.ldOff, t.key] })} />)}
            {canEdit && <div><Button variant="primary" loading={busy} onClick={() => void save()}>Save structured data</Button></div>}
          </div>
        </Card>
        <Card title="Address and indexing">
          <ul className="flex flex-col gap-1.5 text-[13.5px]">
            <li><b>Canonical domain:</b> https://{d.site.domain} <span className="a-muted">(fixed by the site record so links and sitemaps never point to the wrong host)</span></li>
            <li><b>Indexing master switch:</b> {d.site.indexingMaster ? "ON: production domains can be indexed" : "OFF: every page is hidden from search engines until ALLOW_INDEXING=1 is set on the server"}</li>
            <li><b>Custom pages:</b> {d.counts.pages} - <b>Redirects:</b> {d.counts.redirects}</li>
          </ul>
          {!d.site.indexingMaster && <div className="mt-3"><Alert tone="warn">Nothing is indexed yet. That is correct before launch. Turn indexing on at launch (see docs/SEO.md checklist).</Alert></div>}
        </Card>
      </div>
    </div>
  );
}
