/**
 * Run: npx tsx --conditions=react-server scripts/smoke-student.ts
 * Candidate journey against the REAL route handlers on an in-memory PGlite database:
 * register -> OTP -> login -> save steps -> upload documents -> submit -> payment (mock) -> receipt -> email -> files -> password flows.
 */
import { mkdtempSync } from "node:fs";
import { createHmac } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-student-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
for (const k of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "MSG91_AUTH_KEY"]) delete process.env[k];

let passed = 0;
const failures: string[] = [];
function ok(cond: unknown, name: string): void {
  if (cond) { passed++; console.log(`  ok   ${name}`); } else { failures.push(name); console.log(`  FAIL ${name}`); }
}

type Json = { ok: boolean; data?: any; error?: { code: string; message: string; details?: any } }; // eslint-disable-line @typescript-eslint/no-explicit-any

async function main() {
  const { runMigrations, db, closeDb } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { seed } = await import("./seed");
  const { eq, and } = await import("drizzle-orm");
  const { NextRequest } = await import("next/server");
  const { emailOutbox } = await import("../src/server/providers/email");
  const { clearSiteCache } = await import("../src/server/services/sites");

  await runMigrations();
  await seed();
  clearSiteCache();
  const [gs] = await db.select().from(T.sites).where(eq(T.sites.key, "guidance"));
  await db.update(T.siteSettings).set({ registrationFeePaise: null }).where(eq(T.siteSettings.siteId, gs.id));

  // ---- route handlers --------------------------------------------------------------------------------------
  const R = {
    register: (await import("../src/app/api/student/register/route")).POST,
    resend: (await import("../src/app/api/student/resend-otp/route")).POST,
    verifyOtp: (await import("../src/app/api/student/verify-otp/route")).POST,
    login: (await import("../src/app/api/student/login/route")).POST,
    logout: (await import("../src/app/api/student/logout/route")).POST,
    me: (await import("../src/app/api/student/me/route")).GET,
    forgot: (await import("../src/app/api/student/forgot-password/route")).POST,
    reset: (await import("../src/app/api/student/reset-password/route")).POST,
    forgotId: (await import("../src/app/api/student/forgot-login-id/route")).POST,
    chpw: (await import("../src/app/api/student/change-password/route")).POST,
    appGet: (await import("../src/app/api/student/application/route")).GET,
    appPut: (await import("../src/app/api/student/application/route")).PUT,
    submit: (await import("../src/app/api/student/application/submit/route")).POST,
    docsGet: (await import("../src/app/api/student/documents/route")).GET,
    docsPost: (await import("../src/app/api/student/documents/route")).POST,
    docsDel: (await import("../src/app/api/student/documents/route")).DELETE,
    emailDoc: (await import("../src/app/api/student/email-document/route")).POST,
    createOrder: (await import("../src/app/api/payments/create-order/route")).POST,
    verifyPay: (await import("../src/app/api/payments/verify/route")).POST,
    webhook: (await import("../src/app/api/payments/webhook/route")).POST,
    mockGet: (await import("../src/app/api/payments/mock-checkout/route")).GET,
    mockPost: (await import("../src/app/api/payments/mock-checkout/route")).POST,
    files: (await import("../src/app/api/files/[...path]/route")).GET,
  };

  let ipN = 0;
  async function call(h: (req: import("next/server").NextRequest, ctx: { params: Promise<Record<string, string | string[]>> }) => Promise<Response>, method: string, url: string, o: {
    body?: unknown; form?: FormData; cookie?: string; site?: string; origin?: string; headers?: Record<string, string>; params?: Record<string, string | string[]>; raw?: string; fixedIp?: string;
  } = {}): Promise<{ status: number; json: Json; res: Response; cookie?: string }> {
    const headers: Record<string, string> = { host: "localhost:3000", origin: o.origin ?? "http://localhost:3000", "x-site": o.site ?? "guidance", "x-forwarded-for": o.fixedIp ?? `10.0.0.${++ipN}`, ...(o.headers ?? {}) };
    if (o.cookie) headers.cookie = o.cookie;
    let body: BodyInit | undefined;
    if (o.form) body = o.form;
    else if (o.raw !== undefined) { body = o.raw; headers["content-type"] = "application/json"; }
    else if (o.body !== undefined) { body = JSON.stringify(o.body); headers["content-type"] = "application/json"; }
    const res = await h(new NextRequest(`http://localhost:3000${url}`, { method, headers, body }), { params: Promise.resolve(o.params ?? {}) });
    const text = await res.clone().text();
    let json: Json = { ok: false };
    try { json = JSON.parse(text) as Json; } catch { /* binary */ }
    const sc = res.headers.get("set-cookie");
    const m = sc?.match(/student_session=([^;]*)/);
    return { status: res.status, json, res, cookie: m ? (m[1] ? `student_session=${m[1]}` : "") : undefined };
  }

  // ---- fixtures ------------------------------------------------------------------------------------------------
  const png = (w: number, h: number, pad = 64) => {
    const ihdr = Buffer.alloc(25);
    ihdr.writeUInt32BE(13, 0); ihdr.write("IHDR", 4, "latin1"); ihdr.writeUInt32BE(w, 8); ihdr.writeUInt32BE(h, 12);
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ihdr, Buffer.alloc(pad)]);
  };
  const pdf = () => Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n");
  const upload = (cookie: string, type: string, name: string, mime: string, buf: Buffer) => {
    const f = new FormData(); f.set("type", type); f.set("file", new File([new Uint8Array(buf)], name, { type: mime }));
    return call(R.docsPost, "POST", "/api/student/documents", { form: f, cookie });
  };

  const person = { name: "Asha Verma", father: "Rakesh Verma", mother: "Sunita Verma", dob: "2007-05-14", gender: "Female", mobile: "9876500001", email: "Asha@Example.com", password: "Passw0rd!x" };

  // ---- 1. registration + OTP ----------------------------------------------------------------------------------------
  console.log("sign-up + OTP");
  ok((await call(R.register, "POST", "/api/student/register", { body: { ...person, mobile: "12345" } })).status === 400, "bad mobile -> 400");
  ok((await call(R.register, "POST", "/api/student/register", { body: { ...person, password: "short" } })).status === 400, "short password -> 400");
  ok((await call(R.register, "POST", "/api/student/register", { body: person, origin: "https://evil.example" })).status === 403, "cross-origin register -> 403 (CSRF)");
  const reg = await call(R.register, "POST", "/api/student/register", { body: person });
  ok(reg.status === 200 && /^\d{6}$/.test(reg.json.data.devOtp) && reg.json.data.resendInSec === 30, "register -> OTP issued, devOtp echoed (mock SMS)");
  const lg0 = await call(R.login, "POST", "/api/student/login", { body: { identifier: "asha@example.com", password: person.password } });
  ok(lg0.status === 403 && lg0.json.error?.details?.needsVerification === true, "login before verification -> 403 needsVerification");
  const early = await call(R.resend, "POST", "/api/student/resend-otp", { body: { mobile: person.mobile } });
  ok(early.status === 429, "OTP resend inside 30s -> 429");
  ok((await call(R.verifyOtp, "POST", "/api/student/verify-otp", { body: { mobile: person.mobile, code: "000000" } })).status === 400, "wrong OTP -> 400");
  const ver = await call(R.verifyOtp, "POST", "/api/student/verify-otp", { body: { mobile: person.mobile, code: reg.json.data.devOtp } });
  ok(ver.status === 200 && !!ver.cookie && ver.json.data.user.name === "Asha Verma" && ver.json.data.user.father === "Rakesh Verma", "verify-otp -> session cookie + profile");
  ok(/httponly/i.test(ver.res.headers.get("set-cookie") ?? ""), "session cookie is httpOnly");
  let cookie = ver.cookie as string;
  const [stRow] = await db.select().from(T.students).where(eq(T.students.mobile, person.mobile));
  ok(stRow.passwordHash.startsWith("scrypt$") && !!stRow.mobileVerifiedAt, "password hashed server side, mobile verified");

  // ---- 2. session ------------------------------------------------------------------------------------------------------
  console.log("session");
  ok((await call(R.me, "GET", "/api/student/me")).status === 401, "me without cookie -> 401");
  const me0 = await call(R.me, "GET", "/api/student/me", { cookie });
  ok(me0.status === 200 && me0.json.data.app.appNo === "" && me0.json.data.fee.paise === null && me0.json.data.app.paid === false, "me: app created, number hidden until submit, fee not configured");
  const lgBad = await call(R.login, "POST", "/api/student/login", { body: { identifier: "asha@example.com", password: "wrongpass1" } });
  ok(lgBad.status === 401, "wrong password -> 401");
  const lg1 = await call(R.login, "POST", "/api/student/login", { body: { identifier: "Asha@Example.com", password: person.password } });
  ok(lg1.status === 200 && !!lg1.cookie, "login by email");
  cookie = lg1.cookie as string;

  // ---- 3. application steps -----------------------------------------------------------------------------------------------
  console.log("application steps (server validation)");
  const put = (step: number, data: Record<string, unknown>) => call(R.appPut, "PUT", "/api/student/application", { body: { step, data }, cookie });
  ok((await put(1, { state: "Delhi (NCT)", city: "New Delhi", pincode: "11001", addr: "12 Main Road, Dwarka" })).status === 400, "pincode must be 6 digits");
  ok((await put(1, { state: "Delhi (NCT)", city: "Mumbai", pincode: "110001", addr: "12 Main Road, Dwarka" })).status === 400, "city must belong to the state");
  const s1 = await put(1, { state: "Delhi (NCT)", city: "New Delhi", pincode: "110001", addr: "12 Main Road, Dwarka", evil: "<script>" });
  ok(s1.status === 200 && s1.json.data.city === "New Delhi" && s1.json.data.evil === undefined, "step 1 saved (unknown keys dropped)");
  const s1o = await put(1, { state: "Haryana", city: "Jhajjar", cityOther: "Jhajjar", pincode: "124103", addr: "Village Road, Jhajjar" });
  ok(s1o.status === 200 && s1o.json.data.city === "Jhajjar", "step 1: city 'Other' accepts free text");
  await put(1, { state: "Delhi (NCT)", city: "New Delhi", pincode: "110001", addr: "12 Main Road, Dwarka" });

  const base2 = { b10: "CBSE", s10: "DPS", sa10: "Delhi", b12: "CBSE", s12: "DPS", sa12: "Delhi", st12: "Science (PCM)", cat: "General" };
  const bad2a = await put(2, { ...base2, s10st: "Passed", s12st: "Appearing", r10: "1234", y10: String(new Date().getFullYear() - 1) });
  ok(bad2a.status === 400, "class 10 Passed requires marks");
  const bad2b = await put(2, { ...base2, s10st: "Passed", s12st: "Appearing", r10: "1234", y10: String(new Date().getFullYear() - 1), m10: "480", t10: "450" });
  ok(bad2b.status === 400 && /cannot be more than total/.test(JSON.stringify(bad2b.json.error?.details ?? "")), "marks obtained > total rejected");
  const s2 = await put(2, { ...base2, s10st: "Passed", s12st: "Appearing", r10: "1234", y10: String(new Date().getFullYear() - 1), m10: "450", t10: "500", p10: "1", r12: "stale", m12: "99", ey12: String(new Date().getFullYear() + 1) });
  ok(s2.status === 200 && s2.json.data.p10 === "90.00" && s2.json.data.m12 === "" && s2.json.data.r12 === "" && s2.json.data.s12st === "Appearing", "step 2: % computed server side, stale 12th result fields cleared when Appearing");
  const [a2] = await db.select().from(T.applications).where(eq(T.applications.studentId, stRow.id));
  ok(a2.class10Status === "Passed" && a2.class12Status === "Appearing" && a2.currentStep === 3, "s10st/s12st mirrored into dedicated columns, step advanced");
  ok((await put(3, { inst: "Nope", course: "BCA" })).status === 400, "step 3: unknown institution rejected");
  const s3 = await put(3, { inst: "Delhi-NCR Private Colleges", course: "BCA" });
  ok(s3.status === 200 && s3.json.data.course === "BCA", "step 3 saved");

  // ---- 4. documents --------------------------------------------------------------------------------------------------------
  console.log("documents");
  ok((await upload(cookie, "photo", "me.pdf", "application/pdf", pdf())).status === 400, "photo as PDF rejected");
  ok((await upload(cookie, "photo", "tiny.png", "image/png", png(40, 40))).status === 400, "photo below 100x100 rejected");
  ok((await upload(cookie, "photo", "fake.png", "image/png", Buffer.from("not really a png at all, just text"))).status === 400, "fake PNG (magic bytes) rejected");
  ok((await upload(cookie, "aadhaar", "big.pdf", "application/pdf", Buffer.concat([pdf(), Buffer.alloc(2 * 1024 * 1024 + 10)]))).status === 400, "file > 2 MB rejected");
  ok((await upload(cookie, "bogus", "x.pdf", "application/pdf", pdf())).status === 400, "unknown document type rejected");
  const up1 = await upload(cookie, "photo", "me.png", "image/png", png(200, 240));
  ok(up1.status === 201 && up1.json.data.status === "pending" && up1.json.data.url.startsWith("/api/files/documents/"), "photo uploaded (pending verification)");
  ok((await upload(cookie, "signature", "sign.png", "image/png", png(300, 80))).status === 201, "signature uploaded");
  ok((await upload(cookie, "class10", "c10.pdf", "application/pdf", pdf())).status === 201, "class 10 marksheet uploaded");
  ok((await upload(cookie, "id_proof", "aadhaar.pdf", "application/pdf", pdf())).status === 201, "ID proof uploaded");
  const photoRe = await upload(cookie, "photo", "me2.png", "image/png", png(220, 260));
  ok(photoRe.status === 201, "photo replaced");
  const docsNow = await call(R.docsGet, "GET", "/api/student/documents", { cookie });
  ok(Object.keys(docsNow.json.data).sort().join() === "aadhaar,c10,photo,sign" && docsNow.json.data.photo.name === "me2.png", "document list keyed by portal key, newest photo only");
  const submitEarly = await call(R.submit, "POST", "/api/student/application/submit", { cookie });
  ok(submitEarly.status === 400 && /tick the check box/.test(submitEarly.json.error?.message ?? ""), "submit blocked until documents are ticked as checked");
  const s4bad = await put(4, { docsOk: { photo: true } });
  ok(s4bad.status === 400 && /Please preview and tick/.test(s4bad.json.error?.message ?? ""), "step 4 needs every uploaded document ticked");
  const s4 = await put(4, { docsOk: { photo: true, sign: true, c10: true, aadhaar: true } });
  ok(s4.status === 200 && s4.json.data.docs.photo.ok === true && s4.json.data.step >= 5, "step 4 saved, ticks persisted");

  // ---- 5. submit + payment --------------------------------------------------------------------------------------------------
  console.log("submit + payment (mock gateway)");
  const noFee = await call(R.createOrder, "POST", "/api/payments/create-order", { cookie });
  ok(noFee.status === 400 && noFee.json.error?.details?.feeNotConfigured === true, "create-order: fee not configured -> clear error");
  const sub = await call(R.submit, "POST", "/api/student/application/submit", { cookie });
  ok(sub.status === 200 && /^GS\d{2}\d{6}$/.test(sub.json.data.appNo) && sub.json.data.confirmed === true, `submit -> application no ${sub.json.data?.appNo}`);
  await db.update(T.siteSettings).set({ registrationFeePaise: 145000 }).where(eq(T.siteSettings.siteId, gs.id));
  const order = await call(R.createOrder, "POST", "/api/payments/create-order", { cookie });
  ok(order.status === 200 && order.json.data.gateway === "mock" && order.json.data.amountPaise === 145000 && order.json.data.checkoutUrl.startsWith("/pay/mock?order="), "create-order: amount from site settings, mock checkout url");
  const info = await call(R.mockGet, "GET", `/api/payments/mock-checkout?order=${order.json.data.orderId}`, { cookie });
  ok(info.status === 200 && info.json.data.amountPaise === 145000, "mock checkout shows the order");
  const failed = await call(R.mockPost, "POST", "/api/payments/mock-checkout", { cookie, body: { orderId: order.json.data.orderId, outcome: "failure" } });
  ok(failed.status === 200 && failed.json.data.status === "failed", "mock: failure recorded");
  const meF = await call(R.me, "GET", "/api/student/me", { cookie });
  ok(meF.json.data.app.paid === false && !!meF.json.data.app.lastPaymentFailure, "me exposes the failed attempt (no receipt)");
  ok((await call(R.emailDoc, "POST", "/api/student/email-document", { cookie, body: { kind: "receipt" } })).status === 400, "email receipt blocked before payment");
  const order2 = await call(R.createOrder, "POST", "/api/payments/create-order", { cookie });
  ok(order2.status === 200 && order2.json.data.orderId !== order.json.data.orderId, "retry creates a new order");
  ok((await call(R.verifyPay, "POST", "/api/payments/verify", { cookie, body: { orderId: order2.json.data.orderId, paymentId: "pay_forged1", signature: "forged-signature-value" } })).status === 400, "verify: forged signature rejected");
  const before = emailOutbox.length;
  const okPay = await call(R.mockPost, "POST", "/api/payments/mock-checkout", { cookie, body: { orderId: order2.json.data.orderId, outcome: "success" } });
  ok(okPay.status === 200 && okPay.json.data.status === "paid" && /^GSR\d{4}\d{6}$/.test(okPay.json.data.receiptNo), `mock: paid, receipt ${okPay.json.data?.receiptNo}`);
  const [appPaid] = await db.select().from(T.applications).where(eq(T.applications.id, a2.id));
  ok(appPaid.status === "payment_done", "application status -> payment_done");
  const conf = emailOutbox.slice(before).find((m) => /Payment received/.test(m.subject));
  ok(!!conf && [conf.to].flat().includes("asha@example.com") && /FEE PAYMENT RECEIPT/.test(conf.html ?? "") && /registration#\/dashboard\/fee/.test(conf.html ?? ""), "confirmation email with receipt + link sent");
  const mePaid = await call(R.me, "GET", "/api/student/me", { cookie });
  const A = mePaid.json.data.app;
  ok(A.paid === true && A.receiptNo === okPay.json.data.receiptNo && !!A.txn && A.amountPaise === 145000 && A.statusLabel === "Payment done", "me: paid, receipt, txn, status label");
  ok(mePaid.json.data.payments.length === 2 && mePaid.json.data.payments.filter((p: { status: string }) => p.status === "paid").length === 1, "payments list (failed + paid)");
  ok((await call(R.createOrder, "POST", "/api/payments/create-order", { cookie })).status === 409, "cannot pay twice");
  ok((await put(1, { state: "Delhi (NCT)", city: "New Delhi", pincode: "110001", addr: "changed after payment" })).status === 409, "application locked after payment");
  ok((await call(R.docsDel, "DELETE", "/api/student/documents?type=photo", { cookie })).status === 409, "documents locked after payment");

  // ---- 6. webhook ---------------------------------------------------------------------------------------------------------------
  console.log("webhook");
  const hook = (payload: unknown, sig?: string) => {
    const raw = JSON.stringify(payload);
    return call(R.webhook, "POST", "/api/payments/webhook", { raw, origin: "https://gateway.example", headers: { "x-webhook-signature": sig ?? createHmac("sha256", "dev-only-insecure-secret-change-me-0123456789abcdef").update(raw).digest("hex") } });
  };
  ok((await hook({ type: "paid", orderId: order2.json.data.orderId, paymentId: "x", amountPaise: 145000 }, "bad")).status === 401, "webhook: bad signature -> 401");
  const wh = await hook({ type: "paid", orderId: order2.json.data.orderId, paymentId: "dup_pay", amountPaise: 145000 });
  ok(wh.status === 200 && wh.json.data.alreadyPaid === true, "webhook: duplicate delivery is idempotent");
  const whAmt = await hook({ type: "paid", orderId: order.json.data.orderId, paymentId: "p3", amountPaise: 1 });
  ok(whAmt.status === 200 && whAmt.json.data.ignored === "amount mismatch", "webhook: amount mismatch ignored");
  const whUnknown = await hook({ type: "paid", orderId: "mock_order_nope", paymentId: "p4", amountPaise: 1 });
  ok(whUnknown.status === 200 && whUnknown.json.data.ignored === "unknown order", "webhook: unknown order acknowledged");
  const [receipts] = await Promise.all([db.select().from(T.payments).where(and(eq(T.payments.applicationId, a2.id), eq(T.payments.status, "paid")))]);
  ok(receipts.length === 1, "still exactly one paid payment / receipt");
  const mockPre = await call(R.mockGet, "GET", `/api/payments/mock-checkout?order=${order2.json.data.orderId}`, {});
  ok(mockPre.status === 401, "mock checkout requires a session");

  // ---- 7. email + files -----------------------------------------------------------------------------------------------------------
  console.log("email documents + files");
  const n0 = emailOutbox.length;
  const e1 = await call(R.emailDoc, "POST", "/api/student/email-document", { cookie, body: { kind: "receipt" } });
  const e2 = await call(R.emailDoc, "POST", "/api/student/email-document", { cookie, body: { kind: "profile" } });
  ok(e1.status === 200 && e2.status === 200 && emailOutbox.length === n0 + 2, "Email Receipt / Email Profile sent");
  ok(/APPLICATION FORM/.test(emailOutbox[n0 + 1].html ?? "") && /Asha Verma/.test(emailOutbox[n0 + 1].html ?? "") && /Rakesh Verma/.test(emailOutbox[n0 + 1].html ?? ""), "profile email contains the real application data");
  const photoUrl = mePaid.json.data.app.docs.photo.url as string;
  const fget = (cookieHdr?: string, q = "") => call(R.files, "GET", `${photoUrl}${q}`, { cookie: cookieHdr, params: { path: photoUrl.replace("/api/files/", "").split("/") } });
  const f1 = await fget(cookie);
  ok(f1.status === 200 && f1.res.headers.get("content-type") === "image/png" && (await f1.res.arrayBuffer()).byteLength > 50, "owner downloads own document");
  ok((await fget(undefined)).status === 401, "download without session -> 401");
  // another candidate
  const p2 = { ...person, name: "Other Person", mobile: "9876500002", email: "other@example.com" };
  const r2 = await call(R.register, "POST", "/api/student/register", { body: p2 });
  const v2 = await call(R.verifyOtp, "POST", "/api/student/verify-otp", { body: { mobile: p2.mobile, code: r2.json.data.devOtp } });
  ok((await fget(v2.cookie)).status === 403, "another candidate cannot download it -> 403");
  ok((await call(R.verifyPay, "POST", "/api/payments/verify", { cookie: v2.cookie, body: { orderId: order2.json.data.orderId, paymentId: "pay_x", signature: "forged-signature-value" } })).status === 404, "another candidate cannot verify my order");
  const me2 = await call(R.me, "GET", "/api/student/me", { cookie: v2.cookie });
  ok(me2.json.data.app.docs && Object.keys(me2.json.data.app.docs).length === 0 && me2.json.data.app.paid === false, "other candidate sees only their own application");
  // admin permission
  const { signSession } = await import("../src/server/auth/session");
  const [root] = await db.select().from(T.adminUsers).where(eq(T.adminUsers.email, "root@example.com"));
  const adminTok = await signSession({ sub: root.id, kind: "admin", tv: root.tokenVersion }, 60);
  const adminGet = await call(R.files, "GET", photoUrl, { headers: { cookie: `admin_session=${adminTok}` }, params: { path: photoUrl.replace("/api/files/", "").split("/") } });
  ok(adminGet.status === 200, "admin with applications:view can download");
  // signed local URL
  const { getStorageProvider } = await import("../src/server/providers/storage");
  const key = photoUrl.replace("/api/files/documents/", "");
  const signed = await getStorageProvider().signedUrl("documents", key, 60);
  const sg = await call(R.files, "GET", signed, { params: { path: signed.split("?")[0].replace("/api/files/", "").split("/") } });
  ok(sg.status === 200, "local signed URL works without a session");
  const tampered = signed.replace(/sig=(.)/, "sig=x");
  ok((await call(R.files, "GET", tampered, { params: { path: signed.split("?")[0].replace("/api/files/", "").split("/") } })).status === 403, "tampered signed URL -> 403");

  // ---- 8. password flows ------------------------------------------------------------------------------------------------------------
  console.log("password flows");
  ok((await call(R.forgotId, "POST", "/api/student/forgot-login-id", { body: { mobile: "9111111111" } })).status === 404, "forgot login id: unknown mobile -> 404");
  const fid = await call(R.forgotId, "POST", "/api/student/forgot-login-id", { body: { mobile: person.mobile } });
  ok(fid.status === 200 && fid.json.data.loginId === "a***@example.com", "forgot login id -> masked email");
  const fpWrong = await call(R.forgot, "POST", "/api/student/forgot-password", { body: { email: "asha@example.com", mobile: "9000000000" } });
  ok(fpWrong.status === 200 && fpWrong.json.data.devOtp === undefined, "forgot password: mismatch answers the same, no OTP");
  const fp = await call(R.forgot, "POST", "/api/student/forgot-password", { body: { email: "ASHA@example.com", mobile: person.mobile } });
  ok(fp.status === 200 && /^\d{6}$/.test(fp.json.data.devOtp), "forgot password: OTP sent (dev echo)");
  ok((await call(R.reset, "POST", "/api/student/reset-password", { body: { mobile: person.mobile, code: "111111", password: "NewPassw0rd" } })).status === 400, "reset with wrong OTP -> 400");
  const rs = await call(R.reset, "POST", "/api/student/reset-password", { body: { mobile: person.mobile, code: fp.json.data.devOtp, password: "NewPassw0rd" } });
  ok(rs.status === 200, "reset password with OTP");
  ok((await call(R.me, "GET", "/api/student/me", { cookie })).status === 401, "old session revoked after reset");
  const lgNew = await call(R.login, "POST", "/api/student/login", { body: { identifier: "asha@example.com", password: "NewPassw0rd" } });
  ok(lgNew.status === 200, "login with the new password");
  cookie = lgNew.cookie as string;
  ok((await call(R.chpw, "POST", "/api/student/change-password", { cookie, body: { current: "nope-nope-1", password: "Another1Pass" } })).status === 400, "change password: wrong current -> 400");
  const ch = await call(R.chpw, "POST", "/api/student/change-password", { cookie, body: { current: "NewPassw0rd", password: "Another1Pass" } });
  ok(ch.status === 200 && !!ch.cookie && ch.cookie !== cookie, "change password: new session cookie issued");
  ok((await call(R.me, "GET", "/api/student/me", { cookie })).status === 401 && (await call(R.me, "GET", "/api/student/me", { cookie: ch.cookie })).status === 200, "old session invalid, new session works");
  cookie = ch.cookie as string;

  // ---- 9. logout + per-site isolation --------------------------------------------------------------------------------------------------------
  console.log("logout + sites");
  const lo = await call(R.logout, "POST", "/api/student/logout", { cookie });
  ok(lo.status === 200 && lo.cookie === "", "logout clears the cookie");
  const jee = await call(R.me, "GET", "/api/student/me", { cookie, site: "jee" });
  ok(jee.status === 200 && jee.json.data.app.paid === false && jee.json.data.app.appNo === "" && jee.json.data.user.father === "Rakesh Verma", "same identity on another site gets a separate, empty application (profile carried over)");
  const apps = await db.select().from(T.applications).where(eq(T.applications.studentId, stRow.id));
  ok(apps.length === 2 && new Set(apps.map((x) => x.siteId)).size === 2, "one application per site");

  await closeDb();
}

main()
  .then(() => {
    console.log(`\n${passed} passed, ${failures.length} failed`);
    if (failures.length) { console.log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
    process.exit(0);
  })
  .catch((e) => { console.error(e); process.exit(1); });
