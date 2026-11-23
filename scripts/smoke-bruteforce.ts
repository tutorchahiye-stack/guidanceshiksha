/**
 * Run: npx tsx --conditions=react-server scripts/smoke-bruteforce.ts
 * Brute-force defences against the REAL route handlers on an in-memory PGlite database (never touches a real DB):
 * account lock (any IP), per-IP block + Retry-After + exponential backoff, student login, OTP limits, fail-closed limiter, audit trail.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), "bmgi-smoke-bf-"));
process.env.ADMIN_EMAIL = "root@example.com";
process.env.ADMIN_PASSWORD = "Sm0ke-Test-Pass";
for (const k of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "MSG91_AUTH_KEY"]) delete process.env[k];
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith('{"level"')) return; log(...a); }; // hide per-request JSON lines

let passed = 0;
const failures: string[] = [];
const ok = (c: unknown, n: string) => { if (c) { passed++; log(`  ok   ${n}`); } else { failures.push(n); log(`  FAIL ${n}`); } };

/* eslint-disable @typescript-eslint/no-explicit-any */
async function main() {
  const { runMigrations, db, closeDb } = await import("../src/server/db/client");
  const T = await import("../src/server/db/schema");
  const { seed } = await import("./seed");
  const { eq, sql } = await import("drizzle-orm");
  const { NextRequest } = await import("next/server");
  const { clearSiteCache } = await import("../src/server/services/sites");
  const { rateLimit } = await import("../src/server/api/ratelimit");
  await runMigrations(); await seed(); clearSiteCache();

  const adminLogin = (await import("../src/app/api/admin/auth/login/route")).POST;
  const studentLogin = (await import("../src/app/api/student/login/route")).POST;
  const register = (await import("../src/app/api/student/register/route")).POST;
  const verifyOtp = (await import("../src/app/api/student/verify-otp/route")).POST;

  async function call(h: (r: any, c: { params: Promise<Record<string, string>> }) => Promise<Response>, url: string, body: unknown, ip: string) {
    const res = await h(new NextRequest(`http://localhost:3000${url}`, { method: "POST", headers: { host: "localhost:3000", origin: "http://localhost:3000", "x-site": "guidance", "x-forwarded-for": ip, "content-type": "application/json" }, body: JSON.stringify(body) }), { params: Promise.resolve({}) });
    return { status: res.status, retryAfter: Number(res.headers.get("retry-after") ?? 0), json: (await res.json().catch(() => ({}))) as any };
  }
  const A = (email: string, password: string, ip: string) => call(adminLogin, "/api/admin/auth/login", { email, password }, ip);

  log("1. fake email: 5 failures then the 6th is locked");
  const r1: number[] = [];
  for (let i = 0; i < 6; i++) r1.push((await A("nobody@fake.invalid", "wrong-pass-1", "10.1.0.1")).status);
  ok(r1.slice(0, 5).every((s) => s === 401) && r1[5] === 429, `statuses ${r1.join(",")} (5x401 then 429)`);

  log("2. real account: lock applies regardless of IP, even with the right password");
  for (let i = 0; i < 5; i++) await A("root@example.com", `wrong-pass-${i}`, `10.2.0.${i + 1}`); // 5 different IPs
  const locked = await A("root@example.com", "Sm0ke-Test-Pass", "10.2.0.99");
  ok(locked.status === 429 && locked.retryAfter >= 14 * 60, `6th attempt from a new IP with the CORRECT password -> 429, Retry-After ${locked.retryAfter}s`);
  const aud = await db.select().from(T.auditLog).where(eq(T.auditLog.action, "auth.account_locked"));
  ok(aud.length === 1, "account lock written to the audit log");
  const ghost = await A("nobody@fake.invalid", "x", "10.2.0.98");
  ok(ghost.json?.error?.message?.startsWith("Account locked") === locked.json?.error?.message?.startsWith("Account locked"), "locked real account and locked unknown e-mail look identical");

  log("3. one IP spraying many accounts: 20 failures then 429 + Retry-After, block doubles for repeat offenders");
  const codes: number[] = []; let ra = 0;
  for (let i = 0; i < 24; i++) { const r = await A(`spray${i}@fake.invalid`, "wrong-pass-1", "10.3.0.1"); codes.push(r.status); if (r.status === 429) ra = r.retryAfter; }
  ok(codes.slice(0, 20).every((s) => s === 401) && codes.slice(20).every((s) => s === 429), `first 20 -> 401, then 429 (${codes.filter((s) => s === 429).length} blocked)`);
  ok(ra >= 14 * 60, `Retry-After ~15 min (${ra}s)`);
  ok((await A("root@example.com", "Sm0ke-Test-Pass", "10.3.0.1")).status === 429, "blocked IP stays blocked even for a valid login");
  await db.execute(sql`delete from rate_limits where key = 'block:admin:10.3.0.1'`); // simulate the first block expiring
  for (let i = 0; i < 21; i++) await A(`spray2-${i}@fake.invalid`, "wrong-pass-1", "10.3.0.1");
  const res2: any = await db.execute(sql`select ceil(extract(epoch from (expires_at - now())))::int as s from rate_limits where key = 'block:admin:10.3.0.1'`);
  const secs = (res2.rows ?? res2)[0]?.s;
  ok(secs >= 29 * 60, `repeat offender gets a doubled block (${secs}s ~ 30 min)`);

  log("4. student login: same rules");
  const s1: number[] = [];
  for (let i = 0; i < 6; i++) s1.push((await call(studentLogin, "/api/student/login", { identifier: "9000000001", password: "wrong-pass-1" }, "10.4.0.1")).status);
  ok(s1.slice(0, 5).every((s) => s === 401) && s1[5] === 429, `statuses ${s1.join(",")}`);
  const s2: number[] = [];
  for (let i = 0; i < 22; i++) s2.push((await call(studentLogin, "/api/student/login", { identifier: `98000000${String(i).padStart(2, "0")}`, password: "wrong-pass-1" }, "10.4.0.2")).status);
  ok(s2.slice(0, 20).every((s) => s === 401) && s2[20] === 429, "student: 21st failure from one IP -> 429");

  log("5. OTP: 5 verify attempts per code, 3 sends per hour per mobile, 10 per IP");
  const mobile = "9876511111";
  const reg = await call(register, "/api/student/register", { name: "Test Kid", mobile, email: "kid@example.com", password: "Xk9!mQ2vLp" }, "10.5.0.1");
  ok(reg.status === 200 && /^\d{6}$/.test(reg.json?.data?.devOtp), "register sends an OTP");
  const code = reg.json.data.devOtp as string;
  const wrong = code === "000000" ? "111111" : "000000";
  const v: number[] = [];
  for (let i = 0; i < 5; i++) v.push((await call(verifyOtp, "/api/student/verify-otp", { mobile, code: wrong }, `10.5.1.${i}`)).status);
  const sixth = await call(verifyOtp, "/api/student/verify-otp", { mobile, code }, "10.5.1.77");
  ok(v.every((s) => s === 400) && sixth.status === 429, `5 wrong -> 400s, 6th (even with the correct code) -> ${sixth.status}`);
  const { issueOtp } = await import("../src/server/auth/otp");
  const sends: string[] = [];
  for (let i = 0; i < 4; i++) {
    await db.execute(sql`update otp_codes set created_at = now() - interval '5 minutes' where target = ${mobile}`);
    try { await issueOtp({ channel: "mobile", target: mobile, purpose: "signup" }, `10.5.2.${i}`); sends.push("ok"); } catch (e) { sends.push(String((e as { status?: number }).status)); }
  }
  ok(sends[sends.length - 1] === "429", `further OTP sends for one mobile: ${sends.join(",")} (3/hour cap incl. the register send)`);
  const ipSends: string[] = [];
  for (let i = 0; i < 12; i++) {
    try { await issueOtp({ channel: "mobile", target: `98765${20000 + i}`, purpose: "signup" }, "10.5.3.1"); ipSends.push("ok"); } catch (e) { ipSends.push(String((e as { status?: number }).status)); }
  }
  ok(ipSends.filter((x) => x === "ok").length === 10 && ipSends[10] === "429", "OTP sends from one IP capped at 10/hour");

  log("6. limiter store down: login limiters fail CLOSED, public forms fail open");
  const g = globalThis as unknown as { __bmgiDb: { db: { insert: unknown } } };
  const realInsert = g.__bmgiDb.db.insert;
  g.__bmgiDb.db.insert = () => { throw new Error("db down"); };
  const closed = await rateLimit("t:closed", { limit: 5, windowSec: 60, failClosed: true });
  const open = await rateLimit("t:open", { limit: 5, windowSec: 60 });
  g.__bmgiDb.db.insert = realInsert;
  ok(closed.ok === false && open.ok === true, "failClosed denies, default allows when the store errors");

  log(`\n${passed} passed, ${failures.length} failed`);
  await closeDb();
  if (failures.length) { log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
  process.exit(0);
}
main().catch((e) => { log(e); process.exit(1); });
