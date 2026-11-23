import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

/** scrypt with a per-user random salt. Stored format: scrypt$N$r$p$saltB64$hashB64 (no native modules needed). */
const N = 65536, R = 8, P = 1, KEYLEN = 64; // 2^16 (OWASP-recommended scrypt cost); old 2^14 hashes still verify and are upgraded on login
const MAXMEM = 128 * 1024 * 1024;

function scrypt(password: string, salt: Buffer, keylen: number, opts: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => scryptCb(password, salt, keylen, opts, (e, k) => (e ? reject(e) : resolve(k))));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize("NFKC"), salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, "base64");
  const key = await scrypt(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(n), r: Number(r), p: Number(p), maxmem: MAXMEM,
  });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** Burn comparable CPU time when the account does not exist (prevents user enumeration by timing). */
export async function fakeVerify(): Promise<void> {
  await scrypt("dummy", Buffer.alloc(16), KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
}

/** True when the stored hash uses weaker parameters than the current ones (re-hash after a successful login). */
export function needsRehash(stored: string): boolean {
  const [alg, n, r, p] = stored.split("$");
  return alg !== "scrypt" || Number(n) < N || Number(r) < R || Number(p) < P;
}

export { passwordProblem } from "../../lib/password-policy";

export const randomToken = (bytes = 32): string => randomBytes(bytes).toString("base64url");
