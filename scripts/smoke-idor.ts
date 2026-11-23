/**
 * Run: npx tsx --conditions=react-server scripts/smoke-idor.ts
 * IDOR / broken-access-control regression: user B (and a limited admin) tries to reach user A's records by id.
 * Every cross-user attempt must answer 401/403/404 and must never return A's data.
 * Runs the REAL route handlers on an in-memory PGlite database. Refuses to run against a configured DATABASE_URL:
 * NEVER point this at production.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

if (process.env.DATABASE_URL && process.env.ALLOW_IDOR_SMOKE_ON_URL !== "never") console.log("[idor] DATABASE_URL ignored: this script only uses in-memory PGlite.");
delete process.env.DATABASE_URL;
delete process.env.DIRECT_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-idor-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
for (const k of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "MSG91_AUTH_KEY"]) delete process.env[k];
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith('{"level"')) return; log(...a); };

let passed = 0;
const failures: string[] = [];
const ok = (c: unknown, n: string) => { if (c) { passed++; log(`  ok   ${n}`); } else { failures.push(n); log(`  FAIL ${n}`); } };
/** A denial: 401/403/404 and the body must not contain the victim's secret marker. */
const denied = (r: { status: number; text: string }, marker: string, n: string) => ok([401, 403, 404].includes(r.status) && !r.text.includes(marker), `${n} -> ${r.status}`);

/* eslint-disable @typescript-eslint/no-explicit-any */
async function main() {
  const { runMigrations, db, closeDb } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { seed } = await import("./seed");
  const { eq, and } = await import("drizzle-orm");
  const { NextRequest } = await import("next/server");
  const { clearSiteCache } = await import("../src/server/services/sites");
  await runMigrations(); await seed(); clearSiteCache();
  const [guidance] = await db.select().from(T.sites).where(eq(T.sites.key, "guidance"));
  const [jee] = await db.select().from(T.sites).where(eq(T.sites.key, "jee"));

  type H = (r: any, c: { params: Promise<Record<string, string | string[]>> }) => Promise<Response>;
  let n = 0;
  async function call(h: H, method: string, url: string, o: { body?: unknown; cookie?: string; site?: string; params?: Record<string, string | string[]> } = {}) {
    const headers: Record<string, string> = { host: "localhost:3000", origin: "http://localhost:3000", "x-site": o.site ?? "guidance", "x-forwarded-for": `10.9.0.${++n}` };
    if (o.cookie) headers.cookie = o.cookie;
    let body: string | undefined;
    if (o.body !== undefined) { body = JSON.stringify(o.body); headers["content-type"] = "application/json"; }
    const res = await h(new NextRequest(`http://localhost:3000${url}`, { method, headers, body }), { params: Promise.resolve(o.params ?? {}) });
    const text = await res.clone().text();
    const sc = res.headers.get("set-cookie") ?? "";
    return { status: res.status, text, json: (() => { try { return JSON.parse(text); } catch { return {}; } })() as any, cookie: sc.split(";")[0], res };
  }
  const S = {
    register: (await import("../src/app/api/student/register/route")).POST,
    verify: (await import("../src/app/api/student/verify-otp/route")).POST,
    appGet: (await import("../src/app/api/student/application/route")).GET,
    appPut: (await import("../src/app/api/student/application/route")).PUT,
    docs: await import("../src/app/api/student/documents/route"),
    verifyPay: (await import("../src/app/api/payments/verify/route")).POST,
    mock: await import("../src/app/api/payments/mock-checkout/route"),
    files: (await import("../src/app/api/files/[...path]/route")).GET,
  };
  const AD = {
    login: (await import("../src/app/api/admin/auth/login/route")).POST,
    users: await import("../src/app/api/admin/team/users/route"),
    app: await import("../src/app/api/admin/applications/[id]/route"),
    appStatus: (await import("../src/app/api/admin/applications/[id]/status/route")).POST,
    appDoc: await import("../src/app/api/admin/applications/[id]/documents/[docId]/route"),
    pay: await import("../src/app/api/admin/payments/[id]/route"),
    payInvoice: (await import("../src/app/api/admin/payments/[id]/invoice/route")).GET,
    payReceipt: (await import("../src/app/api/admin/payments/[id]/receipt/route")).GET,
    payResend: (await import("../src/app/api/admin/payments/[id]/resend/route")).POST,
    lead: await import("../src/app/api/admin/leads/[id]/route"),
    leadNotes: (await import("../src/app/api/admin/leads/[id]/notes/route")).POST,
    leadMerge: (await import("../src/app/api/admin/leads/[id]/merge/route")).POST,
    student: await import("../src/app/api/admin/students/[id]/route"),
    files: (await import("../src/app/api/admin/files/[...path]/route")).GET,
  };

  const png = () => { const b = Buffer.alloc(25); b.writeUInt32BE(13, 0); b.write("IHDR", 4, "latin1"); b.writeUInt32BE(200, 8); b.writeUInt32BE(240, 12); return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), b, Buffer.alloc(64)]); };
  async function newStudent(mobile: string, email: string, site: string) {
    const reg = await call(S.register as H, "POST", "/api/student/register", { site, body: { name: "Student " + mobile, mobile, email, password: "Xk9!mQ2vLp" } });
    const v = await call(S.verify as H, "POST", "/api/student/verify-otp", { site, body: { mobile, code: reg.json.data.devOtp } });
    return v.cookie; // student_session=...
  }

  log("setup: two students, A owns a document + payment + application");
  const ckA = await newStudent("9876500001", "a-owner@example.com", "guidance");
  const ckB = await newStudent("9876500002", "b-attacker@example.com", "guidance");
  ok(ckA.startsWith("student_session=") && ckB.startsWith("student_session="), "both students signed in");
  const f = new FormData(); f.set("type", "photo"); f.set("file", new File([new Uint8Array(png())], "a.png", { type: "image/png" }));
  const form = new NextRequest("http://localhost:3000/api/student/documents", { method: "POST", headers: { host: "localhost:3000", origin: "http://localhost:3000", "x-site": "guidance", cookie: ckA, "x-forwarded-for": "10.9.9.9" }, body: f });
  ok((await (S.docs.POST as H)(form, { params: Promise.resolve({}) })).status === 201, "A uploaded a photo");
  const [stA] = await db.select().from(T.students).where(eq(T.students.mobile, "9876500001"));
  const [appA] = await db.select().from(T.applications).where(and(eq(T.applications.studentId, stA.id), eq(T.applications.siteId, guidance.id)));
  const [docA] = await db.select().from(T.applicationDocuments).where(eq(T.applicationDocuments.applicationId, appA.id));
  const [payA] = await db.insert(T.payments).values({ siteId: guidance.id, applicationId: appA.id, studentId: stA.id, gateway: "mock", orderId: "order_A_secret", amountPaise: 50000, status: "paid", receiptNo: "RCPT-A-1", paidAt: new Date() }).returning();
  const keyUrl = `/api/files/documents/${docA.storageKey}`;
  const filePath = (u: string) => u.replace("/api/files/", "").split("/");

  log("student B vs A's records");
  denied(await call(S.verifyPay as H, "POST", "/api/payments/verify", { cookie: ckB, body: { orderId: "order_A_secret", paymentId: "pay_x", signature: "sig_sig_sig" } }), "RCPT-A-1", "B verifies A's payment");
  denied(await call(S.mock.GET as H, "GET", "/api/payments/mock-checkout?order=order_A_secret", { cookie: ckB }), "order_A_secret\",\"amount", "B reads A's mock order");
  denied(await call(S.mock.POST as H, "POST", "/api/payments/mock-checkout", { cookie: ckB, body: { orderId: "order_A_secret", outcome: "failure" } }), "RCPT", "B fails A's mock order");
  denied(await call(S.files as H, "GET", keyUrl, { cookie: ckB, params: { path: filePath(keyUrl) } }), "PNG", "B downloads A's document");
  denied(await call(S.files as H, "GET", keyUrl, { params: { path: filePath(keyUrl) } }), "PNG", "anonymous downloads A's document");
  ok([200, 302].includes((await call(S.files as H, "GET", keyUrl, { cookie: ckA, params: { path: filePath(keyUrl) } })).status), "A can download own document (control)");
  const bDocs = await call(S.docs.GET as H, "GET", "/api/student/documents", { cookie: ckB });
  ok(bDocs.status === 200 && !bDocs.text.includes(docA.storageKey) && !bDocs.text.includes("a.png"), "B's document list never contains A's files");
  const bApp = await call(S.appGet as H, "GET", "/api/student/application", { cookie: ckB });
  ok(bApp.status === 200 && !bApp.text.includes(stA.id) && !bApp.text.includes(appA.applicationNo), "B's application view is B's own");
  await call(S.appPut as H, "PUT", "/api/student/application", { cookie: ckB, body: { step: 1, data: { studentId: stA.id, applicationId: appA.id, line1: "hacked" } } });
  const [appA2] = await db.select().from(T.applications).where(eq(T.applications.id, appA.id));
  ok(JSON.stringify(appA2.stepData) === JSON.stringify(appA.stepData), "student id / application id in the body cannot redirect a write to A's application");
  denied(await call(S.docs.DELETE as H, "DELETE", "/api/student/documents?type=photo", { cookie: ckB }), "a.png", "B deletes 'photo' (A's one is untouched)");
  const [stillThere] = await db.select().from(T.applicationDocuments).where(eq(T.applicationDocuments.id, docA.id));
  ok(stillThere && !stillThere.deletedAt, "A's document still exists after B's delete attempt");

  log("limited admin (guidance counsellor) vs the jee site");
  const root = await call(AD.login as H, "POST", "/api/admin/auth/login", { body: { email: "root@example.com", password: "Sm0ke-Test-Pass" } });
  const mk = await call(AD.users.POST as H, "POST", "/api/admin/team/users", { cookie: root.cookie, body: { email: "limited@example.com", name: "Limited Admin", password: "Zx7#Wq9!pLm2", access: [{ siteKey: "guidance", roleKey: "counsellor" }] } });
  ok(mk.status === 201, "created a guidance-only counsellor");
  const cs = (await call(AD.login as H, "POST", "/api/admin/auth/login", { body: { email: "limited@example.com", password: "Zx7#Wq9!pLm2" } })).cookie;
  ok(cs.startsWith("admin_session="), "counsellor signed in");
  const ckJ = await newStudent("9876500003", "jee-kid@example.com", "jee");
  const [stJ] = await db.select().from(T.students).where(eq(T.students.mobile, "9876500003"));
  await call(S.appGet as H, "GET", "/api/student/application", { cookie: ckJ, site: "jee" });
  const [appJ] = await db.select().from(T.applications).where(and(eq(T.applications.studentId, stJ.id), eq(T.applications.siteId, jee.id)));
  const [payJ] = await db.insert(T.payments).values({ siteId: jee.id, applicationId: appJ.id, studentId: stJ.id, gateway: "mock", orderId: "order_J_secret", amountPaise: 99900, status: "paid", receiptNo: "RCPT-J-1", paidAt: new Date() }).returning();
  const [leadJ] = await db.insert(T.leads).values({ siteId: jee.id, name: "Secret Lead", mobile: "9000011111" }).returning();
  const [docJ] = await db.insert(T.applicationDocuments).values({ applicationId: appJ.id, type: "photo", storageBucket: "documents", storageKey: "documents/jee-secret.png", fileName: "jee-secret.png", mimeType: "image/png", sizeBytes: 10 } as any).returning().catch(() => [null as any]);
  const idp = (id: string) => ({ params: { id } });
  denied(await call(AD.app.GET as H, "GET", `/api/admin/applications/${appJ.id}`, { cookie: cs, ...idp(appJ.id) }), stJ.mobile, "counsellor reads a jee application");
  denied(await call(AD.app.PATCH as H, "PATCH", `/api/admin/applications/${appJ.id}`, { cookie: cs, body: { remarks: "pwn" }, ...idp(appJ.id) }), "pwn", "counsellor edits a jee application");
  denied(await call(AD.appStatus as H, "POST", `/api/admin/applications/${appJ.id}/status`, { cookie: cs, body: { status: "rejected", remarks: "x" }, ...idp(appJ.id) }), "rejected", "counsellor changes a jee application status");
  if (docJ) denied(await call(AD.appDoc.GET as H, "GET", `/api/admin/applications/${appJ.id}/documents/${docJ.id}`, { cookie: cs, params: { id: appJ.id, docId: docJ.id } }), "jee-secret", "counsellor gets a signed URL for a jee document");
  denied(await call(AD.pay.GET as H, "GET", `/api/admin/payments/${payJ.id}`, { cookie: cs, ...idp(payJ.id) }), "RCPT-J-1", "counsellor reads a jee payment");
  denied(await call(AD.payInvoice as H, "GET", `/api/admin/payments/${payJ.id}/invoice`, { cookie: cs, ...idp(payJ.id) }), "RCPT-J-1", "counsellor downloads a jee invoice");
  denied(await call(AD.payReceipt as H, "GET", `/api/admin/payments/${payJ.id}/receipt`, { cookie: cs, ...idp(payJ.id) }), "RCPT-J-1", "counsellor downloads a jee receipt");
  denied(await call(AD.payResend as H, "POST", `/api/admin/payments/${payJ.id}/resend`, { cookie: cs, ...idp(payJ.id) }), "sent", "counsellor re-sends a jee receipt");
  denied(await call(AD.lead.GET as H, "GET", `/api/admin/leads/${leadJ.id}`, { cookie: cs, ...idp(leadJ.id) }), "Secret Lead", "counsellor reads a jee lead");
  denied(await call(AD.lead.PATCH as H, "PATCH", `/api/admin/leads/${leadJ.id}`, { cookie: cs, body: { name: "Owned" }, ...idp(leadJ.id) }), "Owned", "counsellor edits a jee lead");
  denied(await call(AD.lead.DELETE as H, "DELETE", `/api/admin/leads/${leadJ.id}`, { cookie: cs, ...idp(leadJ.id) }), "deleted", "counsellor deletes a jee lead");
  denied(await call(AD.leadNotes as H, "POST", `/api/admin/leads/${leadJ.id}/notes`, { cookie: cs, body: { body: "note" }, ...idp(leadJ.id) }), "note\"", "counsellor adds a note to a jee lead");
  denied(await call(AD.leadMerge as H, "POST", `/api/admin/leads/${leadJ.id}/merge`, { cookie: cs, body: { mergeIds: [leadJ.id] }, ...idp(leadJ.id) }), "merged", "counsellor merges into a jee lead");
  denied(await call(AD.student.GET as H, "GET", `/api/admin/students/${stJ.id}`, { cookie: cs, ...idp(stJ.id) }), stJ.mobile, "counsellor reads a jee-only student");
  denied(await call(AD.student.PATCH as H, "PATCH", `/api/admin/students/${stJ.id}`, { cookie: cs, body: { status: "blocked" }, ...idp(stJ.id) }), "blocked", "counsellor blocks a jee-only student");
  const [leadAfter] = await db.select().from(T.leads).where(eq(T.leads.id, leadJ.id));
  ok(leadAfter.name === "Secret Lead" && !leadAfter.deletedAt, "jee lead untouched by the counsellor");
  denied(await call(AD.files as H, "GET", `/api/admin/files/documents/${docA.storageKey}`, { params: { path: ["documents", ...docA.storageKey.split("/")] } }), "PNG", "unauthenticated admin file URL");
  ok((await call(AD.pay.GET as H, "GET", `/api/admin/payments/${payA.id}`, { cookie: root.cookie, ...idp(payA.id) })).status === 200, "super admin reads a payment (control)");

  log(`\n${passed} passed, ${failures.length} failed`);
  await closeDb();
  if (failures.length) { log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
  process.exit(0);
}
main().catch((e) => { log(e); process.exit(1); });
