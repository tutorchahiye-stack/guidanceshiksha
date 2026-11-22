/**
 * npm run: tsx scripts/smoke-admin-site.ts
 * Smoke test (in-memory PGlite) for the site-control admin APIs: media upload pipeline, branding/contact/SEO, countdowns,
 * legal pages (versions + restore), participating institutes, YouTube/integrations. Calls route handlers with `new Request(...)`.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-site-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
delete process.env.SUPABASE_URL;
delete process.env.RESEND_API_KEY;

let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, name: string): void => { if (cond) { passed++; console.log(`  ok   ${name}`); } else { failures.push(name); console.log(`  FAIL ${name}`); } };

type Handler = (req: any, ctx: { params: Promise<Record<string, string | string[]>> }) => Promise<Response>;
type Res = { status: number; body: any };

async function main() {
  const { runMigrations, closeDb } = await import("../src/server/db/client");
  const { seed } = await import("./seed");
  const { NextRequest } = await import("next/server");
  const sharp = (await import("sharp")).default;
  await runMigrations();
  await seed();
  const { clearSiteCache } = await import("../src/server/services/sites");
  clearSiteCache();

  const base = "http://localhost:3000";
  let cookie = "";
  async function call(h: Handler, method: string, url: string, o: { body?: unknown; params?: Record<string, string>; form?: FormData; auth?: boolean } = {}): Promise<Res> {
    const headers: Record<string, string> = { host: "localhost:3000", origin: base };
    if (o.auth !== false && cookie) headers.cookie = cookie;
    let body: any;
    if (o.form) body = o.form;
    else if (o.body !== undefined) { body = JSON.stringify(o.body); headers["content-type"] = "application/json"; }
    const res = await h(new NextRequest(base + url, { method, headers, body }), { params: Promise.resolve(o.params ?? {}) });
    const text = await res.text();
    let parsed: any = text;
    try { parsed = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, body: parsed };
  }
  const R = (p: string) => import(`../src/app/api/admin/${p}/route`) as Promise<Record<string, Handler>>;

  const login = await call((await R("auth/login")).POST, "POST", "/api/admin/auth/login", { body: { email: "root@example.com", password: "Sm0ke-Test-Pass" }, auth: false });
  ok(login.status === 200, "login");
  const lr = await (await R("auth/login")).POST(new NextRequest(base + "/api/admin/auth/login", { method: "POST", headers: { host: "localhost:3000", origin: base, "content-type": "application/json" }, body: JSON.stringify({ email: "root@example.com", password: "Sm0ke-Test-Pass" }) }), { params: Promise.resolve({}) });
  cookie = (lr.headers.get("set-cookie") ?? "").split(";")[0];
  ok(cookie.startsWith("admin_session="), "session cookie");

  // ------------------------------------------------------------------ media
  console.log("media");
  const media = await R("media");
  const mediaId = await R("media/[id]");
  const png = await sharp({ create: { width: 3000, height: 1500, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const upload = async (name: string, type: string, data: Buffer | string, extra: Record<string, string> = {}, site = "guidance") => {
    const form = new FormData();
    form.set("file", new File([data as any], name, { type }));
    for (const [k, v] of Object.entries(extra)) form.set(k, v);
    return call(media.POST, "POST", `/api/admin/media?site=${site}`, { form });
  };
  const noAuth = await call(media.GET, "GET", "/api/admin/media", { auth: false });
  ok(noAuth.status === 401, "media list needs login");
  const up = await upload("big logo.png", "image/png", png, { folder: "Logos", alt: "Guidance logo" });
  ok(up.status === 201 && up.body.data.mime === "image/webp", "png converted to webp");
  ok(up.body.data.width === 2000 && up.body.data.height === 1000, "resized to max 2000px (no distortion)");
  ok(!!up.body.data.thumbUrl && up.body.data.folder === "logos", "thumb + normalised folder");
  const asset = up.body.data;
  const again = await upload("big logo copy.png", "image/png", png);
  ok(again.status === 200 && again.body.data.duplicate === true && again.body.data.id === asset.id, "duplicate upload returns existing asset");
  const svg = await upload("mark.svg", "image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20" onload="alert(1)"><script>alert(1)</script><rect width="40" height="20" fill="red"/><a href="javascript:alert(1)"><circle r="3"/></a></svg>`);
  ok(svg.status === 201 && svg.body.data.mime === "image/svg+xml", "svg accepted");
  const svgBytes = await (await import("node:fs/promises")).readFile(path.join(process.env.UPLOADS_DIR!, "public-assets", ...svg.body.data.key.split("/")), "utf8");
  ok(!/script|onload|javascript:/i.test(svgBytes) && /<rect/.test(svgBytes), "svg sanitised (script/onload/javascript: removed)");
  const badSvg = await upload("x.svg", "image/svg+xml", `<!DOCTYPE svg [<!ENTITY a "b">]><svg xmlns="http://www.w3.org/2000/svg"/>`);
  ok(badSvg.status === 400, "svg with entities rejected");
  const pdf = await upload("brochure.pdf", "application/pdf", Buffer.from("%PDF-1.4\n%test\n"));
  ok(pdf.status === 201 && pdf.body.data.kind === "pdf", "pdf accepted");
  ok((await upload("evil.png", "image/png", Buffer.from("<html>hi</html>"))).status === 400, "non-image content rejected");
  ok((await upload("big.png", "image/png", Buffer.alloc(5 * 1024 * 1024 + 10, 1))).status === 400, "over 5 MB rejected");
  const list = await call(media.GET, "GET", "/api/admin/media?q=logo&type=image");
  ok(list.status === 200 && list.body.data.length === 1 && list.body.meta.total === 1 && list.body.meta.folders.includes("logos"), "list with search/type/folders");
  const patched = await call(mediaId.PATCH, "PATCH", `/api/admin/media/${asset.id}`, { params: { id: asset.id }, body: { alt: "Guidance Shiksha logo", title: "Main logo", folder: "branding" } });
  ok(patched.status === 200 && patched.body.data.alt === "Guidance Shiksha logo" && patched.body.data.folder === "branding", "patch alt/title/folder");

  // ------------------------------------------------------------------ branding / contact / SEO
  console.log("site");
  const siteR = await R("site");
  const g0 = await call(siteR.GET, "GET", "/api/admin/site?site=guidance");
  ok(g0.status === 200 && g0.body.data.indexing.effective === false && Array.isArray(g0.body.data.contact.phones), "site GET + indexing status (off)");
  ok((await call(siteR.GET, "GET", "/api/admin/site")).status === 400, "site GET needs ?site");
  const br = await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", { body: { branding: { logoLightKey: asset.key } } });
  ok(br.status === 200 && br.body.data.branding.logoLight.url === asset.url && br.body.data.branding.logoLight.mediaId === asset.id, "branding: logo set from media");
  const used = await call(mediaId.DELETE, "DELETE", `/api/admin/media/${asset.id}`, { params: { id: asset.id } });
  ok(used.status === 409 && /in use/i.test(used.body.error.message), "delete blocked while used as logo");
  const badPhone = await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", { body: { contact: { phones: ["12345"], emails: [], whatsapp: "", address: "", officeHours: "", social: [] } } });
  ok(badPhone.status === 400, "invalid phone rejected");
  const tooMany = await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", { body: { contact: { phones: ["9821100625", "8826252305", "9999999999"], emails: [], whatsapp: "", address: "", officeHours: "", social: [] } } });
  ok(tooMany.status === 400, "more than 2 phones rejected");
  const ct = await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", {
    body: { contact: {
      phones: ["098211 00625", "+91-88262-52305"], emails: ["Admission@GuidanceShiksha.com", "info@guidanceshiksha.com"], whatsapp: "98211 00625",
      address: "Sector 11, Dwarka, New Delhi 110075", mapUrl: "https://maps.app.goo.gl/abc123", mapEmbedUrl: `<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12" width="600"></iframe>`,
      officeHours: "Mon-Sat 10 AM - 6 PM", social: [{ name: "Instagram", url: "https://instagram.com/guidanceshiksha" }],
    } },
  });
  ok(ct.status === 200 && ct.body.data.contact.phones[0] === "+91 98211 00625" && ct.body.data.contact.phones[1] === "+91 88262 52305", "phones normalised to +91");
  ok(ct.body.data.contact.whatsapp === "919821100625" && ct.body.data.contact.emails[0] === "admission@guidanceshiksha.com", "whatsapp + email normalised");
  ok(ct.body.data.contact.mapEmbedUrl.startsWith("https://www.google.com/maps/embed") && ct.body.data.contact.address.includes("Dwarka"), "map embed extracted from iframe, address saved");
  ok((await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", { body: { contact: { phones: [], emails: [], whatsapp: "", address: "", mapEmbedUrl: "https://evil.example.com/maps/embed", officeHours: "", social: [] } } })).status === 400, "non-Google map embed rejected");
  const { getSiteSettings } = await import("../src/server/content/settings");
  const pub = await getSiteSettings("guidance");
  ok(pub.contact.phones[0] === "+91 98211 00625" && pub.address?.includes("Dwarka") && pub.map.url === "https://maps.app.goo.gl/abc123" && pub.branding.logoLight === asset.url, "public settings reflect the changes");
  const cj = await call(siteR.GET, "GET", "/api/admin/site?site=jee");
  ok(cj.status === 200 && cj.body.data.headOffice?.phones[0] === "+91 98211 00625", "other sites can see the Guidance head office defaults");
  const seoR = await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", { body: { seo: { title: "Guidance Shiksha", description: "Admissions help", keywords: ["ipu", "admission"], verification: { google: "abc123-XYZ" } }, analytics: { gaId: "G-ABC123XYZ", gtmId: "GTM-ABCD12", metaPixelId: "123456789012345" } } });
  ok(seoR.status === 200 && seoR.body.data.seo.verification.google === "abc123-XYZ" && seoR.body.data.analytics.gaId === "G-ABC123XYZ", "seo + analytics saved");
  ok((await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", { body: { analytics: { gaId: "nonsense", gtmId: "", metaPixelId: "" } } })).status === 400, "bad GA id rejected");

  // ------------------------------------------------------------------ countdowns
  console.log("countdowns");
  const cds = await R("countdowns");
  const cdId = await R("countdowns/[id]");
  const cdDup = await R("countdowns/[id]/duplicate");
  const cdOrder = await R("countdowns/reorder");
  const l0 = await call(cds.GET, "GET", "/api/admin/countdowns?site=guidance");
  ok(l0.status === 200 && l0.body.data.items.length >= 1 && !!l0.body.data.activeStripId, "list: seeded strip is the active one");
  const soon = new Date(Date.now() + 5 * 86400_000).toISOString();
  const mk = await call(cds.POST, "POST", "/api/admin/countdowns?site=guidance", { body: { label: "Round 2 closes", subtitle: "Hurry", targetAt: soon, linkUrl: "/registration", ctaLabel: "Register", placement: "home_strip", priority: 90, active: true } });
  ok(mk.status === 200 && mk.body.data.status === "live", "create countdown");
  ok((await call(cds.POST, "POST", "/api/admin/countdowns?site=guidance", { body: { label: "x", targetAt: soon, placement: "home_strip", priority: 1, active: true } })).status === 400, "label too short rejected");
  ok((await call(cds.POST, "POST", "/api/admin/countdowns?site=guidance", { body: { label: "Bad window", targetAt: soon, placement: "banner", priority: 1, active: true, startsAt: soon, endsAt: new Date(Date.now()).toISOString() } })).status === 400, "end before start rejected");
  const l1 = await call(cds.GET, "GET", "/api/admin/countdowns?site=guidance");
  ok(l1.body.data.activeStripId === mk.body.data.id, "highest priority live strip wins");
  const { getCountdowns } = await import("../src/server/content/catalog");
  const pubCd = await getCountdowns("guidance", "home_strip");
  ok(pubCd[0]?.label === "Round 2 closes", "public getCountdowns returns the new top strip");
  const dup = await call(cdDup.POST, "POST", `/api/admin/countdowns/${mk.body.data.id}/duplicate`, { params: { id: mk.body.data.id } });
  ok(dup.status === 200 && dup.body.data.active === false && /copy/.test(dup.body.data.label), "duplicate (inactive copy)");
  const ids = l1.body.data.items.map((i: any) => i.id).reverse();
  ok((await call(cdOrder.POST, "POST", "/api/admin/countdowns/reorder", { body: { ids } })).status === 200, "reorder");
  const l2 = await call(cds.GET, "GET", "/api/admin/countdowns?site=guidance");
  ok(l2.body.data.items[0].id === ids[0], "reorder changes priority order");
  const upd = await call(cdId.PATCH, "PATCH", `/api/admin/countdowns/${mk.body.data.id}`, { params: { id: mk.body.data.id }, body: { active: false } });
  ok(upd.status === 200 && upd.body.data.status === "off", "toggle off");
  const del = await call(cdId.DELETE, "DELETE", `/api/admin/countdowns/${dup.body.data.id}`, { params: { id: dup.body.data.id } });
  ok(del.status === 200, "delete (soft)");
  ok((await call(cdId.PATCH, "PATCH", `/api/admin/countdowns/${dup.body.data.id}`, { params: { id: dup.body.data.id }, body: { active: true } })).status === 404, "deleted countdown is gone");

  // ------------------------------------------------------------------ legal
  console.log("legal");
  const lg = await R("legal");
  const lgId = await R("legal/[id]");
  const lgRestore = await R("legal/[id]/restore");
  const ll = await call(lg.GET, "GET", "/api/admin/legal?site=guidance");
  ok(ll.status === 200 && ll.body.data.items.length === 4 && ll.body.data.missingStandard.length === 0, "list: 4 seeded standard pages");
  const priv = ll.body.data.items.find((i: any) => i.slug === "privacy-policy");
  const pv0 = await call(lgId.GET, "GET", `/api/admin/legal/${priv.id}`, { params: { id: priv.id } });
  ok(pv0.status === 200 && pv0.body.data.versions.length === 1 && pv0.body.data.page.body.length > 0, "page + version history");
  const orig = pv0.body.data.page.body;
  const ed = await call(lgId.PATCH, "PATCH", `/api/admin/legal/${priv.id}`, { params: { id: priv.id }, body: { body: [{ h: "New heading", p: ["Hello [contact us](/contact) or [mail](mailto:a@b.com)."], list: ["one", "two", ""] }], note: "Rewrite" } });
  ok(ed.status === 200 && ed.body.data.version === 2 && ed.body.data.body[0].list.length === 2, "edit creates version 2 (empty items dropped)");
  ok((await call(lgId.PATCH, "PATCH", `/api/admin/legal/${priv.id}`, { params: { id: priv.id }, body: { body: [{ p: ["[x](javascript:alert(1))"] }] } })).status === 400, "javascript: link rejected");
  const hideStd = await call(lgId.PATCH, "PATCH", `/api/admin/legal/${priv.id}`, { params: { id: priv.id }, body: { published: false } });
  ok(hideStd.status === 400, "standard page cannot be hidden (site would fall back to default text)");
  const { getLegalPage } = await import("../src/server/content/catalog");
  const rs = await call(lgRestore.POST, "POST", `/api/admin/legal/${priv.id}/restore`, { params: { id: priv.id }, body: { version: 1 } });
  ok(rs.status === 200 && rs.body.data.version === 3 && JSON.stringify(rs.body.data.body) === JSON.stringify(orig), "restore v1 as new v3");
  const pubLegal = await getLegalPage("guidance", "privacy-policy");
  ok(pubLegal?.version === 3, "public page shows the restored version");
  const cust = await call(lg.POST, "POST", "/api/admin/legal?site=guidance", { body: { slug: "cookie-policy", title: "Cookie Policy", body: [{ h: "Cookies", p: ["We use cookies."] }], published: true } });
  const hid = await call(lgId.PATCH, "PATCH", `/api/admin/legal/${cust.body.data.id}`, { params: { id: cust.body.data.id }, body: { published: false } });
  ok(hid.status === 200 && hid.body.data.version === 1 && hid.body.data.published === false, "custom page: hide does not create a version");
  ok((await getLegalPage("guidance", "cookie-policy")) === null, "hidden custom page is not served");
  ok(cust.status === 200 && cust.body.data.standard === false && cust.body.data.version === 1, "custom page created");
  ok((await call(lg.POST, "POST", "/api/admin/legal?site=guidance", { body: { slug: "cookie-policy", title: "Again" } })).status === 409, "duplicate slug rejected");
  ok((await call(lgId.DELETE, "DELETE", `/api/admin/legal/${priv.id}`, { params: { id: priv.id } })).status === 400, "standard page cannot be deleted");
  ok((await call(lgId.DELETE, "DELETE", `/api/admin/legal/${cust.body.data.id}`, { params: { id: cust.body.data.id } })).status === 200, "custom page deleted");

  // ------------------------------------------------------------------ institutes
  console.log("institutes");
  const ins = await R("institutes");
  const insId = await R("institutes/[id]");
  const insBulk = await R("institutes/bulk");
  const insOrder = await R("institutes/reorder");
  const insColleges = await R("institutes/colleges");
  const i0 = await call(ins.GET, "GET", "/api/admin/institutes?site=guidance");
  ok(i0.status === 200 && i0.body.data.items.length > 0, "list seeded institutes");
  const before = i0.body.data.items.length;
  const mkI = await call(ins.POST, "POST", "/api/admin/institutes?site=guidance", { body: { name: "Test Institute of Tech", city: "Delhi", url: "https://example.edu.in", logoMediaId: asset.id, active: true } });
  ok(mkI.status === 200 && mkI.body.data.logoUrl === asset.url, "create with logo from media");
  ok((await call(ins.POST, "POST", "/api/admin/institutes?site=guidance", { body: { name: "No scheme", url: "ftp://x" } })).status === 400, "bad website rejected");
  const cs = await call(insColleges.GET, "GET", "/api/admin/institutes/colleges?q=a");
  ok(cs.status === 200 && cs.body.data.length > 0, "college search for linking");
  const link = await call(insId.PATCH, "PATCH", `/api/admin/institutes/${mkI.body.data.id}`, { params: { id: mkI.body.data.id }, body: { collegeId: cs.body.data[0].id } });
  ok(link.status === 200 && link.body.data.collegeName === cs.body.data[0].name, "link to a college");
  const bulk = await call(insBulk.POST, "POST", "/api/admin/institutes/bulk?site=guidance", { body: { names: "1. Alpha College, Noida\nBeta Institute - Gurugram\n\nAlpha College\nTest Institute of Tech\n- Gamma University" } });
  ok(bulk.status === 200 && bulk.body.data.added === 3 && bulk.body.data.skipped === 1, "bulk add many (dedupes, skips existing)");
  const i1 = await call(ins.GET, "GET", "/api/admin/institutes?site=guidance");
  ok(i1.body.data.items.length === before + 4 && i1.body.data.items.some((x: any) => x.name === "Beta Institute" && x.city === "Gurugram"), "bulk rows listed with cities");
  const order = i1.body.data.items.map((x: any) => x.id).reverse();
  ok((await call(insOrder.POST, "POST", "/api/admin/institutes/reorder", { body: { ids: order } })).status === 200, "reorder");
  const i2 = await call(ins.GET, "GET", "/api/admin/institutes?site=guidance");
  ok(i2.body.data.items[0].id === order[0], "new order persisted");
  const hide = await call(insId.PATCH, "PATCH", `/api/admin/institutes/${mkI.body.data.id}`, { params: { id: mkI.body.data.id }, body: { active: false } });
  ok(hide.status === 200 && hide.body.data.active === false, "hide institute");
  const delUsed = await call(mediaId.DELETE, "DELETE", `/api/admin/media/${asset.id}`, { params: { id: asset.id } });
  ok(delUsed.status === 409, "media still blocked while used by logo/institute");
  ok((await call(insId.DELETE, "DELETE", `/api/admin/institutes/${mkI.body.data.id}`, { params: { id: mkI.body.data.id } })).status === 200, "delete institute");
  const delSvg = await call(mediaId.DELETE, "DELETE", `/api/admin/media/${svg.body.data.id}`, { params: { id: svg.body.data.id } });
  ok(delSvg.status === 200, "unused media can be deleted");

  // ------------------------------------------------------------------ integrations / youtube
  console.log("integrations");
  const integ = await R("integrations");
  const yt = await R("integrations/youtube-test");
  const ig = await call(integ.GET, "GET", "/api/admin/integrations?site=guidance");
  ok(ig.status === 200 && ig.body.data.providers.some((p: any) => p.key === "indexing" && p.on === false), "integrations status (indexing off)");
  const ysave = await call(integ.PATCH, "PATCH", "/api/admin/integrations?site=guidance", { body: { youtubePlaylistIds: ["https://www.youtube.com/playlist?list=PLabcdefghij123456", "PLabcdefghij123456"] } });
  ok(ysave.status === 200 && ysave.body.data.youtubePlaylistIds.length === 1 && ysave.body.data.youtubePlaylistIds[0] === "PLabcdefghij123456", "playlist link -> id, deduped");
  ok((await call(integ.PATCH, "PATCH", "/api/admin/integrations?site=guidance", { body: { youtubePlaylistIds: ["not a playlist!"] } })).status === 400, "bad playlist rejected");
  ok((await getSiteSettings("guidance")).youtubePlaylistIds[0] === "PLabcdefghij123456", "public settings have the playlist id");
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (u: any) => {
    if (String(u).startsWith("https://www.youtube.com/feeds/videos.xml?playlist_id=PLabcdefghij123456")) {
      const entries = Array.from({ length: 7 }, (_, i) => `<entry><yt:videoId>vid${i}abcdef</yt:videoId><title>Video ${i}</title><published>2026-0${i + 1}-01T00:00:00+00:00</published></entry>`).join("");
      return new Response(`<feed xmlns:yt="x"><title>Counselling Tips</title>${entries}</feed>`, { status: 200 });
    }
    return new Response("not found", { status: 404 });
  }) as any;
  const t1 = await call(yt.POST, "POST", "/api/admin/integrations/youtube-test", { body: { playlist: "https://www.youtube.com/playlist?list=PLabcdefghij123456" } });
  ok(t1.status === 200 && t1.body.data.ok && t1.body.data.videos.length === 5 && t1.body.data.title === "Counselling Tips" && t1.body.data.videos[0].title === "Video 6", "test button: latest 5 videos, newest first");
  const t2 = await call(yt.POST, "POST", "/api/admin/integrations/youtube-test", { body: { playlist: "PLzzzzzzzzzz999999" } });
  ok(t2.status === 200 && t2.body.data.ok === false && /Public or Unlisted/.test(t2.body.data.message), "test button: friendly error for unknown playlist");
  globalThis.fetch = realFetch;

  // ------------------------------------------------------------------ RBAC
  console.log("rbac");
  const { db } = await import("../src/server/db");
  const T = await import("../src/server/db/schema");
  const { and, eq } = await import("drizzle-orm");
  const { hashPassword } = await import("../src/server/auth/password");
  const [viewerRole] = await db.select().from(T.roles).where(eq(T.roles.key, "viewer")).limit(1);
  const gsite = (await db.select().from(T.sites).where(eq(T.sites.key, "guidance")))[0];
  const [vu] = await db.insert(T.adminUsers).values({ email: "viewer@example.com", name: "Viewer", passwordHash: await hashPassword("Viewer-Pass-123"), status: "active" } as any).returning();
  await db.insert(T.userSiteRoles).values({ userId: vu.id, siteId: gsite.id, roleId: viewerRole.id });
  const lv = await (await R("auth/login")).POST(new NextRequest(base + "/api/admin/auth/login", { method: "POST", headers: { host: "localhost:3000", origin: base, "content-type": "application/json" }, body: JSON.stringify({ email: "viewer@example.com", password: "Viewer-Pass-123" }) }), { params: Promise.resolve({}) });
  const rootCookie = cookie;
  cookie = (lv.headers.get("set-cookie") ?? "").split(";")[0];
  ok(cookie.startsWith("admin_session="), "viewer can log in");
  ok((await call(cds.POST, "POST", "/api/admin/countdowns?site=guidance", { body: { label: "Nope nope", targetAt: soon, placement: "home_strip", priority: 1, active: true } })).status === 403, "viewer cannot create countdowns");
  ok((await call(siteR.PATCH, "PATCH", "/api/admin/site?site=guidance", { body: { analytics: { gaId: "", gtmId: "", metaPixelId: "" } } })).status === 403, "viewer cannot change site settings");
  ok((await call(lgId.PATCH, "PATCH", `/api/admin/legal/${priv.id}`, { params: { id: priv.id }, body: { title: "Hacked title" } })).status === 403, "viewer cannot edit legal pages");
  ok((await call(ins.POST, "POST", "/api/admin/institutes?site=guidance", { body: { name: "Nope Institute" } })).status === 403, "viewer cannot add institutes");
  ok((await call(ins.GET, "GET", "/api/admin/institutes?site=jee")).status === 403, "viewer has no access to other sites");
  cookie = rootCookie;
  void and;

  await closeDb();
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) { console.log("Failures:\n - " + failures.join("\n - ")); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });
