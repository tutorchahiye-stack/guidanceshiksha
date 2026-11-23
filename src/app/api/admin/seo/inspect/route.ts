import { z } from "zod";
import { badRequest, route } from "../../_lib/deps";
import { requireSiteFromQuery } from "../../_lib/site";
import { isProdHost, normalizeHost } from "@/lib/seo/hosts";

const dec = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ");
const strip = (s: string) => dec(s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
const attr = (tag: string, name: string) => {
  const m = new RegExp(`${name}=(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);
  return dec(m?.[1] ?? m?.[2] ?? "");
};

/** Fetches the LIVE public page and reports what search engines see: title, description, canonical, robots, H1, alt text, links, JSON-LD (with validity). */
export const GET = route({ auth: "admin", permission: { feature: "seo", action: "view" }, query: z.object({ path: z.string().max(300) }) }, async ({ query, site, req }) => {
  const s = requireSiteFromQuery(site);
  const path = query.path.startsWith("/") && !query.path.startsWith("//") ? query.path.split("#")[0] : null;
  if (!path) throw badRequest("Path must start with /");
  const reqHost = normalizeHost(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  const prod = isProdHost(reqHost);
  const base = prod ? `https://${s.domain}` : req.nextUrl.origin;
  const url = `${base}${path}${prod ? "" : `${path.includes("?") ? "&" : "?"}site=${s.key}`}`;
  let res: Response;
  const t0 = Date.now();
  try {
    res = await fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15000), headers: { "user-agent": "SeoInspector/1.0" } });
  } catch (e) {
    throw badRequest(`Could not load the page: ${e instanceof Error ? e.message : "error"}`);
  }
  const ms = Date.now() - t0;
  const html = res.status < 300 || res.status === 404 ? await res.text() : "";
  const head = /<head[\s\S]*?<\/head>/i.exec(html)?.[0] ?? "";
  const body = html.slice(head.length);
  const metas = head.match(/<meta\s[^>]*>/gi) ?? [];
  const meta = (key: string, by: "name" | "property" = "name") => {
    const m = metas.find((x) => attr(x, by).toLowerCase() === key);
    return m ? attr(m, "content") : "";
  };
  const canonical = attr(head.match(/<link\s[^>]*rel=["']canonical["'][^>]*>/i)?.[0] ?? "", "href");
  const h1s = (body.match(/<h1[\s\S]*?<\/h1>/gi) ?? []).map(strip).filter(Boolean);
  const imgs = body.match(/<img\s[^>]*>/gi) ?? [];
  const noAlt = imgs.filter((i) => !/\salt=/i.test(i) || /\salt=(""|'')/i.test(i)).length;
  const links = (body.match(/<a\s[^>]*href=(?:"[^"]*"|'[^']*')/gi) ?? []).map((a) => attr(a, "href"));
  const internal = links.filter((h) => (h.startsWith("/") && !h.startsWith("//")) || h.includes(s.domain)).length;
  const words = strip(body.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")).split(/\s+/).filter(Boolean).length;
  const ld = (html.match(/<script[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) ?? []).map((sc) => {
    const raw = sc.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      const j = JSON.parse(raw);
      const nodes: { "@type"?: string | string[] }[] = Array.isArray(j) ? j : [j];
      return { ok: true, types: nodes.map((n) => [n?.["@type"]].flat().join("/")), json: j as unknown };
    } catch {
      return { ok: false, types: ["Invalid JSON"], json: null as unknown };
    }
  });
  const title = strip(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? "");
  const description = meta("description");
  const robots = meta("robots");
  const noindexHeader = /noindex/i.test(res.headers.get("x-robots-tag") ?? "");
  const hidden = /noindex/i.test(robots) || noindexHeader;
  const c = (key: string, label: string, state: "pass" | "warn" | "fail", tip: string) => ({ key, label, state, tip });
  const checks = [
    c("status", "Page loads (HTTP 200)", res.status === 200 ? "pass" : "fail", `Status ${res.status}${res.status >= 300 && res.status < 400 ? ` (redirects to ${res.headers.get("location")})` : ""}.`),
    c("title", "Title 30-60 characters", !title ? "fail" : title.length >= 30 && title.length <= 62 ? "pass" : "warn", `Now ${title.length} characters.`),
    c("desc", "Description 120-160 characters", !description ? "fail" : description.length >= 110 && description.length <= 165 ? "pass" : "warn", `Now ${description.length} characters.`),
    c("h1", "Exactly one H1", h1s.length === 1 ? "pass" : "fail", h1s.length === 0 ? "No H1 found." : `${h1s.length} H1 tag(s) found.`),
    c("canonical", "Canonical set", canonical ? "pass" : "fail", canonical || "Missing canonical link."),
    c("alt", "All images have alt text", noAlt === 0 ? "pass" : "warn", `${noAlt} of ${imgs.length} images have no alt text.`),
    c("links", "Internal links (3 or more)", internal >= 3 ? "pass" : "warn", `${internal} internal link(s).`),
    c("og", "Share image set", meta("og:image", "property") ? "pass" : "warn", meta("og:image", "property") || "No og:image."),
    c("ld", "Structured data valid", ld.length === 0 ? "warn" : ld.every((x) => x.ok) ? "pass" : "fail", ld.length ? `${ld.length} block(s): ${ld.flatMap((x) => x.types).join(", ")}` : "No JSON-LD on this page."),
    c("index", "Allowed in search", hidden ? "warn" : "pass", hidden ? `Hidden from search (${noindexHeader ? "X-Robots-Tag header" : "meta robots"}). Expected on staging and localhost.` : "Indexable."),
  ];
  const w = { pass: 1, warn: 0.5, fail: 0 } as const;
  const score = Math.round((checks.reduce((n, x) => n + w[x.state], 0) / checks.length) * 100);
  return { url: prod ? `https://${s.domain}${path}` : url, status: res.status, ms, title, description, canonical, robots: robots || (noindexHeader ? "X-Robots-Tag: noindex" : "index, follow"), ogImage: meta("og:image", "property"), h1: h1s, images: imgs.length, imagesNoAlt: noAlt, internalLinks: internal, words, ld, checks, score };
});
