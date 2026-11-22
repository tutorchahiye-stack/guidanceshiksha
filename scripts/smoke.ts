/**
 * npm run db:smoke: end-to-end backend smoke test on an in-memory PGlite database (never touches your data).
 * migrate -> seed -> lead -> student (OTP) -> application -> documents -> payment (mock) -> RBAC -> auth -> route().
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";

// Force isolated infra BEFORE any server module is imported.
delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
delete process.env.RAZORPAY_KEY_ID;
delete process.env.SUPABASE_URL;

let passed = 0;
const failures: string[] = [];
function ok(cond: unknown, name: string): void {
  if (cond) { passed++; console.log(`  ok   ${name}`); } else { failures.push(name); console.log(`  FAIL ${name}`); }
}
async function rejects(p: Promise<unknown>, name: string, status?: number): Promise<void> {
  try { await p; ok(false, `${name} (expected rejection)`); } catch (e) {
    const s = (e as { status?: number }).status;
    ok(status === undefined || s === status, `${name}${s ? ` -> ${s}` : ""}`);
  }
}

async function main() {
  const { runMigrations, db, closeDb } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { seed } = await import("./seed");
  const { eq, count } = await import("drizzle-orm");

  console.log("migrate + seed");
  ok((await runMigrations()) === "pglite", "migrations applied on PGlite");
  const seeded = await seed();
  ok(seeded.counts.colleges > 30 && seeded.counts.sites === 3, `seed: ${seeded.counts.colleges} colleges, 3 sites`);
  const again = await seed();
  ok(again.counts.colleges === seeded.counts.colleges, "seed is idempotent");
  const [{ n: progCount }] = await db.select({ n: count() }).from(T.collegeProgrammes);
  ok(progCount > 100, `college_programmes seeded (${progCount})`);

  const { requireSiteByKey, clearSiteCache } = await import("../src/server/services/sites");
  clearSiteCache();
  const gs = await requireSiteByKey("guidance");
  const js = await requireSiteByKey("jee");

  console.log("leads");
  const { createLead } = await import("../src/server/services/leads");
  const l1 = await createLead({ siteId: gs.id, name: "Asha Verma", mobile: "+91 98765 43210", city: "Delhi", course: "B.Tech / B.E.", consent: true, utm: { utm_source: "google" } });
  ok(l1.status === "new" && l1.mobile === "9876543210", "lead created, mobile normalised");
  const l2 = await createLead({ siteId: gs.id, name: "Asha V", mobile: "9876543210" });
  ok(l2.status === "duplicate" && l2.duplicateOf === l1.id, "duplicate lead linked to original");
  const l3 = await createLead({ siteId: js.id, name: "Asha", mobile: "9876543210" });
  ok(l3.status === "new", "same mobile on another site is not a duplicate");
  await rejects(createLead({ siteId: gs.id, name: "X", mobile: "12345" }), "invalid mobile rejected", 400);

  console.log("student + OTP");
  const { registerStudent, verifySignupOtp, authenticateStudent, studentSessionFromToken } = await import("../src/server/auth/student");
  const { signSession } = await import("../src/server/auth/session");
  const reg = await registerStudent({ name: "Rohan Gupta", mobile: "9123456780", email: "Rohan@Example.com", password: "Student#123", siteId: gs.id, profile: { city: "Noida" } });
  ok(!!reg.devCode && /^\d{6}$/.test(reg.devCode), "OTP issued (dev echo)");
  await rejects(authenticateStudent("9123456780", "Student#123"), "login blocked until mobile verified", 403);
  await rejects(verifySignupOtp("9123456780", "000000"), "wrong OTP rejected", 400);
  const st = await verifySignupOtp("9123456780", reg.devCode as string);
  ok(!!st.mobileVerifiedAt, "OTP verified");
  await rejects(authenticateStudent("rohan@example.com", "wrong-pass1"), "wrong password rejected", 401);
  const logged = await authenticateStudent("rohan@example.com", "Student#123");
  ok(logged.id === st.id, "student login by email");
  const tok = await signSession({ sub: st.id, kind: "student", tv: st.tokenVersion }, 60);
  ok((await studentSessionFromToken(tok))?.studentId === st.id, "student JWT round trip");
  ok((await studentSessionFromToken(tok.slice(0, -2) + "xx")) === null, "tampered JWT rejected");
  await rejects(registerStudent({ name: "Dup", mobile: "9123456780", password: "Student#123", siteId: js.id }), "verified mobile cannot re-register", 409);
  // second site registration is just another profile on the same identity
  const [{ n: profiles }] = await db.select({ n: count() }).from(T.studentSiteProfiles).where(eq(T.studentSiteProfiles.studentId, st.id));
  ok(profiles === 1, "site profile created");

  console.log("application + documents");
  const { getOrCreateApplication, saveApplicationStep, changeApplicationStatus } = await import("../src/server/services/applications");
  const { application: app, created } = await getOrCreateApplication(gs.id, st.id);
  ok(created && /^GS\d{2}000001$/.test(app.applicationNo), `application no ${app.applicationNo}`);
  ok((await getOrCreateApplication(gs.id, st.id)).created === false, "one application per student per site");
  const jsApp = await getOrCreateApplication(js.id, st.id);
  ok(/^JS\d{2}000001$/.test(jsApp.application.applicationNo), "separate number series per site");
  const saved = await saveApplicationStep(app.id, st.id, { step: 3, data: { s10st: "passed", s12st: "appearing", board: "CBSE" }, courseChoices: ["B.Tech CSE"], submit: true });
  ok(saved.class10Status === "passed" && saved.class12Status === "appearing" && !!saved.submittedAt, "step data + s10st/s12st saved");

  const { storeApplicationDocument, getStorageProvider } = await import("../src/server/providers/storage");
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  const stored = await storeApplicationDocument(app.id, "photo", { name: "me.png", mime: "image/png", body: png });
  await db.insert(T.applicationDocuments).values({ applicationId: app.id, type: "photo", ...stored });
  const url = await getStorageProvider().signedUrl("documents", stored.storageKey);
  ok(url.includes("sig="), "document stored + signed URL");
  await rejects(storeApplicationDocument(app.id, "photo", { name: "x.png", mime: "image/png", body: Buffer.from("not an image") }), "fake PNG rejected", 400);
  await rejects(storeApplicationDocument(app.id, "photo", { name: "big.pdf", mime: "application/pdf", body: Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(2 * 1024 * 1024)]) }), "file > 2MB rejected", 400);

  console.log("payment (mock gateway)");
  const { createPaymentOrder, verifyAndConfirmPayment, markPaymentPaid } = await import("../src/server/services/payments");
  const { mockCheckoutComplete, getPaymentGateway } = await import("../src/server/providers/payments");
  ok(getPaymentGateway().name === "mock", "mock gateway selected");
  await rejects(createPaymentOrder({ applicationId: app.id, studentId: st.id }), "fee not announced -> 400", 400);
  await db.update(T.siteSettings).set({ registrationFeePaise: 50000 }).where(eq(T.siteSettings.siteId, gs.id));
  const { payment, order } = await createPaymentOrder({ applicationId: app.id, studentId: st.id });
  ok(payment.amountPaise === 50000 && payment.status === "pending" && !!order.checkout.checkoutUrl, "order created from site fee");
  await rejects(verifyAndConfirmPayment({ orderId: order.orderId, paymentId: "pay_x", signature: "bad" }), "bad signature rejected", 400);
  await changeApplicationStatus(app.id, "docs_pending");
  await rejects(changeApplicationStatus(app.id, "admitted"), "illegal transition rejected", 409);
  await changeApplicationStatus(app.id, "verified");
  const cb = mockCheckoutComplete(order.orderId);
  const paid = await verifyAndConfirmPayment({ orderId: order.orderId, ...cb });
  ok(paid.payment.status === "paid" && /^GSR\d{10}$/.test(paid.payment.receiptNo ?? ""), `payment paid, receipt ${paid.payment.receiptNo}`);
  ok((await markPaymentPaid(order.orderId, "mock", cb.paymentId)).alreadyPaid, "confirmation is idempotent");
  const [afterPay] = await db.select().from(T.applications).where(eq(T.applications.id, app.id));
  ok(afterPay.status === "payment_done", "verified application advanced to payment_done");
  const { after } = await changeApplicationStatus(app.id, "admitted");
  ok(after.status === "admitted" && !!after.admittedAt, "admitted");

  console.log("admin auth + RBAC");
  const { authenticateAdmin, adminSessionFromToken, revokeAdminSessions } = await import("../src/server/auth/admin");
  const { hashPassword, verifyPassword } = await import("../src/server/auth/password");
  const { can, scopeSites, requirePermission, loadAdminSession } = await import("../src/server/rbac");
  ok(await verifyPassword("abc12345", await hashPassword("abc12345")), "scrypt hash/verify");
  const root = await authenticateAdmin("ROOT@example.com", "Sm0ke-Test-Pass");
  const rootToken = await signSession({ sub: root.id, kind: "admin", tv: root.tokenVersion }, 60);
  const rootSession = await adminSessionFromToken(rootToken);
  ok(!!rootSession?.isSuperAdmin && scopeSites(rootSession).length === 3, "super admin: session from JWT, 3 sites");
  ok(can(rootSession, "cuet", "users", "delete") && can(rootSession, "guidance", "audit", "export"), "super admin bypass");
  await revokeAdminSessions(root.id);
  ok((await adminSessionFromToken(rootToken)) === null, "revoked token no longer valid");

  const [counsellor] = await db.insert(T.adminUsers).values({ email: "c@example.com", name: "Counsellor", passwordHash: await hashPassword("Counsel#123") }).returning();
  const [accounts] = await db.insert(T.adminUsers).values({ email: "a@example.com", name: "Accounts", passwordHash: await hashPassword("Accounts#123") }).returning();
  const role = async (k: string) => (await db.select().from(T.roles).where(eq(T.roles.key, k)))[0].id;
  await db.insert(T.userSiteRoles).values([
    { userId: counsellor.id, siteId: gs.id, roleId: await role("counsellor") },
    { userId: accounts.id, siteId: js.id, roleId: await role("accounts") },
    { userId: accounts.id, siteId: gs.id, roleId: await role("viewer") },
  ]);
  const cs = await loadAdminSession(counsellor.id);
  ok(can(cs, "guidance", "leads", "edit") && can(cs, gs.id, "applications", "export"), "counsellor: leads:edit + applications:export on guidance");
  ok(!can(cs, "jee", "leads", "view"), "counsellor: no access to jee");
  ok(!can(cs, "guidance", "payments", "view") && !can(cs, "guidance", "leads", "delete") && !can(cs, "guidance", "users", "view"), "counsellor: no payments/delete/users");
  ok(scopeSites(cs).join() === gs.id, "counsellor scope = [guidance]");
  const ac = await loadAdminSession(accounts.id);
  ok(can(ac, "jee", "payments", "edit") && !can(ac, "guidance", "payments", "view"), "accounts: payments on jee only (viewer on guidance)");
  ok(scopeSites(ac, "payments", "view").join() === js.id && scopeSites(ac).length === 2, "scopeSites filters by feature");
  ok(can(ac, "all", "payments", "view") && !can(ac, "all", "settings", "edit"), "'all' = any site");
  let blocked = false; try { requirePermission(cs!, "guidance", "payments", "view"); } catch (e) { blocked = (e as { status?: number }).status === 403; }
  ok(blocked, "requirePermission throws 403");
  for (let i = 0; i < 5; i++) await authenticateAdmin("c@example.com", "nope-nope1").catch(() => undefined);
  await rejects(authenticateAdmin("c@example.com", "Counsel#123"), "account locked after 5 failures", 429);

  console.log("route() wrapper");
  const { NextRequest } = await import("next/server");
  const { route } = await import("../src/server/api/route");
  const POST = route(
    { body: z.object({ name: z.string().min(2), mobile: z.string() }), rateLimit: { key: "smoke-lead", limit: 3, windowSec: 60 } },
    async ({ body, site, ip }) => { const lead = await createLead({ siteId: site.id, name: body.name, mobile: body.mobile, ip, source: "api" }); return { id: lead.id, site: site.key }; },
  );
  const mk = (b: unknown, h: Record<string, string> = {}) => new NextRequest("http://localhost:3000/api/leads", { method: "POST", body: JSON.stringify(b), headers: { host: "localhost:3000", origin: "http://localhost:3000", "x-site": "cuet", ...h } });
  const r1 = await POST(mk({ name: "Neha", mobile: "9000000001" }), { params: Promise.resolve({}) });
  const j1 = (await r1.json()) as { ok: boolean; data?: { site: string }; };
  ok(r1.status === 200 && j1.ok && j1.data?.site === "cuet", "route: 200 {ok,data} with site from x-site");
  const r2 = await POST(mk({ name: "N" }), { params: Promise.resolve({}) });
  ok(r2.status === 400 && ((await r2.json()) as { error: { code: string } }).error.code === "BAD_REQUEST", "route: zod failure -> 400");
  const r3 = await POST(mk({ name: "Neha", mobile: "9000000002" }, { origin: "https://evil.example" }), { params: Promise.resolve({}) });
  ok(r3.status === 403, "route: cross-origin POST -> 403");
  await POST(mk({ name: "Neha", mobile: "9000000003" }), { params: Promise.resolve({}) });
  const r5 = await POST(mk({ name: "Neha", mobile: "9000000004" }), { params: Promise.resolve({}) });
  ok(r5.status === 429 && !!r5.headers.get("retry-after"), "route: rate limit -> 429 + Retry-After");
  const ADMIN_ONLY = route({ auth: "admin" }, async () => ({ secret: 1 }));
  const r6 = await ADMIN_ONLY(new NextRequest("http://localhost:3000/api/admin/x", { headers: { host: "localhost:3000" } }), { params: Promise.resolve({}) });
  ok(r6.status === 401, "route: admin route without cookie -> 401 (cookie reading outside Next request context is treated as no session)");

  console.log("misc");
  const { toCsv } = await import("../src/server/api/csv");
  ok(toCsv([{ a: "=SUM(1)", b: 'x,"y"' }], [{ header: "A", value: (r) => r.a }, { header: "B", value: (r) => r.b }]).includes("'=SUM(1)"), "csv: formula injection neutralised + quoting");
  const { createPasswordReset, resetPasswordWithToken } = await import("../src/server/auth/reset");
  const reset = await createPasswordReset("student", "9123456780", "smoke");
  ok(!!reset, "password reset token created");
  await resetPasswordWithToken("student", reset!.token, "NewPass#456");
  await rejects(resetPasswordWithToken("student", reset!.token, "Another#789"), "reset token is single-use", 400);
  ok((await authenticateStudent("9123456780", "NewPass#456")).id === st.id, "login with new password");
  ok((await studentSessionFromToken(tok)) === null, "old sessions revoked by reset");
  ok((await createPasswordReset("student", "9999999999", "smoke")) === null, "unknown account -> null (no enumeration)");
  const { audit } = await import("../src/server/api/audit");
  await audit({ admin: rootSession, ip: "127.0.0.1" }, { action: "smoke.test", entity: "lead", entityId: l1.id, after: { password: "x", ok: 1 } });
  const [log] = await db.select().from(T.auditLog).where(eq(T.auditLog.action, "smoke.test"));
  ok(!!log && JSON.stringify(log.after).includes("[redacted]"), "audit row written, secrets redacted");

  console.log("data layer v2");
  ok((await db.select({ n: count() }).from(T.legalPages))[0].n === 12, "legal pages seeded: 4 per site");
  ok((await db.select({ n: count() }).from(T.countdowns))[0].n === 3, "countdowns seeded: 1 per site");
  const [jeeSettings] = await db.select().from(T.siteSettings).where(eq(T.siteSettings.siteId, (await db.select().from(T.sites).where(eq(T.sites.key, "jee")))[0].id));
  ok(!!jeeSettings.catalogScope && jeeSettings.catalogScope.departments.length === 1, "jee catalog scope = engineering only");
  const { getDepartmentsScoped, getCountdowns, getLegalPage, getStates, getCities } = await import("../src/server/content");
  ok((await getDepartmentsScoped("jee")).every((d) => d.slug === "engineering-and-technology"), "getDepartmentsScoped(jee) engineering only");
  ok((await getDepartmentsScoped("cuet")).every((d) => d.courses.every((c) => c.level === "UG")), "getDepartmentsScoped(cuet) UG only");
  ok((await getCountdowns("guidance", "home_strip")).length === 1, "getCountdowns reads the DB row");
  ok((await getLegalPage("jee", "refund-policy"))?.version === 1, "getLegalPage reads the DB row");
  ok((await getStates()).length > 0 && (await getCities()).length > 0, "geo loaders fall back to static data when the geo tables are empty");
  const [geoState] = await db.insert(T.states).values({ slug: "delhi", name: "Delhi" }).returning();
  await rejects(db.insert(T.states).values({ slug: "delhi", name: "Delhi again" }), "states.slug is unique");
  const [ct] = await db.insert(T.cities).values({ stateId: geoState.id, slug: "delhi", name: "Delhi", region: "delhi" }).returning();
  await db.insert(T.pincodes).values({ pincode: "110075", officeName: "Dwarka S.O", stateId: geoState.id, cityId: ct.id });
  await rejects(db.insert(T.pincodes).values({ pincode: "110075", officeName: "Dwarka S.O", stateId: geoState.id }), "pincode + office is unique");
  const { runMigrations: rm2 } = await import("../src/server/db/client");
  ok((await rm2()) === "pglite", "migrations are re-runnable");

  await closeDb();
}

main()
  .then(() => {
    console.log(`\n${passed} passed, ${failures.length} failed`);
    if (failures.length) { console.log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
    process.exit(0);
  })
  .catch((e) => { console.error("SMOKE CRASHED:", e); process.exit(1); });
