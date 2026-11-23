"use client";
import { useState } from "react";
import { Guard, useAdmin } from "../AdminProvider";
import { useWorkSite } from "../site/useWorkSite";
import { PageHeader, Tabs } from "../ui";
import { DefaultsTab } from "./DefaultsTab";
import { PagesTab } from "./PagesTab";
import { RedirectsTab } from "./RedirectsTab";
import { CheckTab, MissingTab, SitemapTab } from "./ToolsTabs";

type Tab = "pages" | "defaults" | "redirects" | "missing" | "sitemap" | "check";

/** Admin > SEO: one place to control titles, descriptions, share images, redirects, robots/sitemap and structured data for the site chosen in the switcher. */
export function SeoCentre() {
  return <Guard feature="seo"><Inner /></Guard>;
}

function Inner() {
  const { can, siteName } = useAdmin();
  const ws = useWorkSite();
  const [tab, setTab] = useState<Tab>("pages");
  const [prefill, setPrefill] = useState<string | undefined>();
  const canEdit = can("seo", "edit");
  const domain = { guidance: "guidanceshiksha.in", jee: "jeescholarship.com", cuet: "cuetscholarship.com" }[ws.key] ?? ws.key;
  return (
    <>
      <PageHeader title="SEO" subtitle={`How ${siteName(ws.key)} appears in Google and when shared. Changes go live right after you save.`} actions={ws.picker} />
      <Tabs label="SEO sections" tabs={[
        { key: "pages", label: "Pages" }, { key: "defaults", label: "Defaults" }, { key: "redirects", label: "Redirects" },
        { key: "missing", label: "Missing pages" }, { key: "sitemap", label: "Sitemap and robots" }, { key: "check", label: "Check a page" },
      ]} value={tab} onChange={setTab} />
      <div className="mt-4">
        {tab === "pages" && <PagesTab key={ws.key} site={ws.key} domain={domain} canEdit={canEdit} />}
        {tab === "defaults" && <DefaultsTab key={ws.key} site={ws.key} canEdit={canEdit} />}
        {tab === "redirects" && <RedirectsTab key={ws.key + (prefill ?? "")} site={ws.key} canEdit={canEdit} canExport={can("seo", "export") || can("seo", "view")} prefill={prefill} onPrefillUsed={() => setPrefill(undefined)} />}
        {tab === "missing" && <MissingTab key={ws.key} site={ws.key} canEdit={canEdit} onRedirect={(p) => { setPrefill(p); setTab("redirects"); }} />}
        {tab === "sitemap" && <SitemapTab key={ws.key} site={ws.key} />}
        {tab === "check" && <CheckTab key={ws.key} site={ws.key} domain={domain} />}
      </div>
    </>
  );
}
