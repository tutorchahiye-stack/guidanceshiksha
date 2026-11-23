import { z } from "zod";
import { audit, badRequest, csvResponse, route, toCsv } from "../../_lib/deps";
import { requireSiteFromQuery } from "../../_lib/site";
import { parseCsv } from "../../_lib/csvparse";
import { cleanRedirect, getSeoConfig, updateSeoConfig } from "@/server/content/seo-config";
import { revalidateContent } from "@/server/content/revalidate";
import { checkRedirects, type RedirectRule } from "@/lib/seo/redirects";
import type { SiteKey } from "@/server/db/enums";

const MAX = 2000;

/** GET -> rules + health warnings. GET ?format=csv -> CSV download (from,to,code,enabled,note). */
export const GET = route({ auth: "admin", permission: { feature: "seo", action: "view" }, query: z.object({ format: z.enum(["json", "csv"]).default("json") }) }, async ({ query, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  const rules = (await getSeoConfig(s.key as SiteKey)).redirects;
  if (query.format === "csv") {
    await audit({ admin, ip, requestId }, { action: "seo.redirects.export", entity: "site_settings", siteId: s.id, after: { rows: rules.length } });
    return csvResponse(`redirects-${s.key}.csv`, toCsv(rules, [{ header: "from", value: (r) => r.from }, { header: "to", value: (r) => r.to }, { header: "code", value: (r) => r.code }, { header: "enabled", value: (r) => (r.enabled === false ? "no" : "yes") }, { header: "note", value: (r) => r.note }]));
  }
  return { rules, warnings: checkRedirects(rules.filter((r) => r.enabled !== false)) };
});

const rule = z.object({ from: z.string().max(300), to: z.string().max(500), code: z.coerce.number().default(301), note: z.string().max(200).optional(), enabled: z.boolean().optional() });
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), rule, oldFrom: z.string().max(300).optional() }),
  z.object({ action: z.literal("delete"), froms: z.array(z.string().max(300)).min(1).max(500) }),
  z.object({ action: z.literal("toggle"), froms: z.array(z.string().max(300)).min(1).max(500), enabled: z.boolean() }),
  z.object({ action: z.literal("import"), csv: z.string().max(600_000), replace: z.boolean().optional() }),
]);

export const POST = route({ auth: "admin", permission: { feature: "seo", action: "edit" }, body }, async ({ body: b, site, admin, ip, requestId }) => {
  const s = requireSiteFromQuery(site);
  let imported = 0;
  const errors: string[] = [];
  const { before, after } = await updateSeoConfig(s.key as SiteKey, (c) => {
    const upsert = (r: RedirectRule, old?: string) => {
      const i = c.redirects.findIndex((x) => x.from === (old ?? r.from));
      const j = c.redirects.findIndex((x) => x.from === r.from);
      if (i >= 0) { c.redirects[i] = r; if (j >= 0 && j !== i) c.redirects.splice(j, 1); } else if (j >= 0) c.redirects[j] = r; else c.redirects.push(r);
    };
    if (b.action === "save") {
      const r = cleanRedirect(b.rule);
      if (typeof r === "string") throw badRequest(r);
      upsert(r, b.oldFrom);
    } else if (b.action === "delete") {
      const set = new Set(b.froms);
      c.redirects = c.redirects.filter((r) => !set.has(r.from));
    } else if (b.action === "toggle") {
      const set = new Set(b.froms);
      for (const r of c.redirects) if (set.has(r.from)) { if (b.enabled) delete r.enabled; else r.enabled = false; }
    } else {
      const rows = parseCsv(b.csv);
      if (!rows.length) throw badRequest("The CSV needs a header row (from,to,code) and at least one rule");
      if (b.replace) c.redirects = [];
      rows.forEach((row, i) => {
        const r = cleanRedirect({ from: row.from ?? row.oldUrl ?? row.source, to: row.to ?? row.newUrl ?? row.destination ?? row.target, code: row.code || row.type || 301, note: row.note, enabled: !/^(no|false|0|off)$/i.test(row.enabled ?? "") });
        if (typeof r === "string") errors.push(`Row ${i + 2}: ${r}`); else { upsert(r); imported++; }
      });
    }
    if (c.redirects.length > MAX) throw badRequest(`At most ${MAX} redirects per site`);
    return c;
  }, admin!.userId);
  await audit({ admin, ip, requestId }, { action: `seo.redirects.${b.action}`, entity: "site_settings", siteId: s.id, before: { count: before.redirects.length }, after: { count: after.redirects.length, imported } });
  revalidateContent("settings", s.key);
  return { rules: after.redirects, warnings: checkRedirects(after.redirects.filter((r) => r.enabled !== false)), imported, errors: errors.slice(0, 20) };
});
