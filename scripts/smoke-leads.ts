/**
 * Run: npx tsx --conditions=react-server scripts/smoke-leads.ts
 * Lead capture against the REAL route handlers on in-memory PGlite: partial drafts (merge, privacy, honeypot, gating),
 * conversion on submit (dedupe), UTM mirroring, outbox events, promote draft -> lead, abandoned sweep.
 */
delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
for (const k of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "MSG91_AUTH_KEY"]) delete process.env[k];

let passed = 0;
const failures: string[] = [];
function ok(cond: unknown, name: string): void {
  if (cond) { passed++; console.log(`  ok   ${name}`); } else { failures.push(name); console.log(`  FAIL ${name}`); }
}

async function main() {
  const { runMigrations, db, closeDb } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { seed } = await import("./seed");
  const { eq } = await import("drizzle-orm");
  const { NextRequest } = await import("next/server");
  const { clearSiteCache } = await import("../src/server/services/sites");
  const svc = await import("../src/server/services/leads");
  await runMigrations();
  await seed();
  clearSiteCache();
  const [gs] = await db.select().from(T.sites).where(eq(T.sites.key, "guidance"));

  const drafts = (await import("../src/app/api/public/lead-drafts/route")).POST;
  const leadsPost = (await import("../src/app/api/public/leads/route")).POST;
  let ipN = 0;
  const call = async (h: typeof drafts, url: string, body: unknown, origin = "http://localhost:3000") => {
    const res = await h(new NextRequest(`http://localhost:3000${url}`, {
      method: "POST", body: JSON.stringify(body),
      headers: { host: "localhost:3000", origin, "x-site": "guidance", "x-forwarded-for": `10.1.0.${++ipN}`, "content-type": "application/json" },
    }), { params: Promise.resolve({}) });
    return { status: res.status, json: (await res.json()) as { ok: boolean; data?: { saved?: boolean } } };
  };
  const SID = "sess-aaaaaaaa-0001";
  const rowsOf = () => db.select().from(T.leadDrafts).where(eq(T.leadDrafts.siteId, gs.id));

  console.log("drafts");
  ok((await call(drafts, "/api/public/lead-drafts", { sessionId: SID, formKey: "home-enquiry", fields: { city: "Delhi" } })).json.data?.saved === false, "nothing identifiable -> not stored");
  ok((await rowsOf()).length === 0, "no draft row yet");
  ok((await call(drafts, "/api/public/lead-drafts", { sessionId: SID, formKey: "home-enquiry", fields: { name: "A" } })).json.data?.saved === false, "1-char name -> not stored");
  const r1 = await call(drafts, "/api/public/lead-drafts", { sessionId: SID, formKey: "home-enquiry", step: "name", fields: { name: "Riya Sen", password: "secret", otp: "123456", cardNumber: "4111" }, utm: { utm_source: "google", utm_campaign: "brand" } });
  ok(r1.status === 200 && r1.json.data?.saved === true, "name >= 2 chars -> stored");
  let d = (await rowsOf())[0];
  ok(d.name === "Riya Sen" && !("password" in d.fields) && !("otp" in d.fields) && !("cardNumber" in d.fields), "sensitive fields never stored");
  await call(drafts, "/api/public/lead-drafts", { sessionId: SID, formKey: "home-enquiry", step: "mobile", fields: { mobile: "98765 43210", course: "BBA" } });
  const all = await rowsOf();
  d = all[0];
  ok(all.length === 1 && d.mobile === "9876543210" && d.fields.name === "Riya Sen" && d.fields.course === "BBA" && d.lastStep === "mobile", "later saves merge into the same draft; mobile extracted");
  ok(d.utm.utm_source === "google", "attribution kept on the draft");
  ok((await call(drafts, "/api/public/lead-drafts", { sessionId: "sess-bbbbbbbb-0002", formKey: "popup", fields: { name: "Bot Person" }, website: "http://spam" })).json.data?.saved === false, "honeypot -> silent no-store");
  ok((await call(drafts, "/api/public/lead-drafts", { sessionId: SID, formKey: "x", fields: { name: "Zed Zed" } }, "https://evil.example")).status === 403, "cross-origin -> 403");

  console.log("submit converts the draft");
  const sub = await call(leadsPost as never, "/api/public/leads", { name: "Riya Sen", mobile: "9876543210", course: "BBA", source: "home", sessionId: SID, utm: { utm_source: "google", utm_medium: "cpc", utm_campaign: "brand", referrer: "google.com" } });
  ok(sub.status === 200, "lead submitted");
  const [lead] = await db.select().from(T.leads).where(eq(T.leads.mobile, "9876543210"));
  ok(lead && lead.utmSource === "google" && lead.utmMedium === "cpc" && lead.utmCampaign === "brand" && lead.referrer === "google.com", "utm_* mirrored into columns");
  d = (await rowsOf())[0];
  ok(d.convertedLeadId === lead.id, "draft marked converted (deduped with the lead)");
  const saved = await call(drafts, "/api/public/lead-drafts", { sessionId: SID, formKey: "home-enquiry", fields: { name: "Riya Sen X" } });
  ok(saved.json.data?.saved === true && (await rowsOf())[0].name === "Riya Sen", "converted draft is not changed any more");

  console.log("outbox + admin helpers");
  const ev = await db.select().from(T.outboxEvents);
  ok(ev.some((e) => e.type === "lead_created" && e.aggregateId === lead.id), "lead_created event emitted");
  const mine = await svc.saveLeadDraft({ siteId: gs.id, sessionId: "sess-cccccccc-0003", formKey: "popup", fields: { name: "Kabir", mobile: "9123456780" } });
  ok(!!mine, "service saves a draft");
  await db.update(T.leadDrafts).set({ updatedAt: new Date(Date.now() - 3600_000) }).where(eq(T.leadDrafts.sessionId, "sess-cccccccc-0003"));
  ok((await svc.sweepAbandonedDrafts()) >= 1, "idle draft swept");
  await svc.sweepAbandonedDrafts();
  const ab = (await db.select().from(T.outboxEvents)).filter((e) => e.type === "draft_abandoned");
  ok(ab.length === 1, "draft_abandoned emitted exactly once (idempotent)");
  const promoted = await svc.promoteDraft(mine!.id, null);
  ok(promoted.status !== "converted" && promoted.mobile === "9123456780" && promoted.source.startsWith("draft:"), "draft promoted to a lead");
  let blocked = false;
  const noMobile = await svc.saveLeadDraft({ siteId: gs.id, sessionId: "sess-dddddddd-0004", formKey: "popup", fields: { name: "No Phone" } });
  try { await svc.promoteDraft(noMobile!.id, null); } catch { blocked = true; }
  ok(blocked, "draft without a mobile cannot be promoted");

  await closeDb();
}

main()
  .then(() => {
    console.log(`\n${passed} passed, ${failures.length} failed`);
    if (failures.length) { console.log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
    process.exit(0);
  })
  .catch((e) => { console.error(e); process.exit(1); });
