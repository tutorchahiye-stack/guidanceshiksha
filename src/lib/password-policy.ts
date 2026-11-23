/**
 * Password policy shared by the server (enforcement) and the browser (strength hint). Pure functions, no imports.
 * Rules: length, letters + numbers, not a well-known password, not derived from the account's own identifiers.
 */
const COMMON = new Set(`password password1 password12 password123 password1234 passw0rd p@ssw0rd p@ssword pass1234 qwerty qwerty1 qwerty12 qwerty123 qwerty1234 qwertyuiop
123456 1234567 12345678 123456789 1234567890 12345678910 111111 11111111 000000 00000000 123123 123123123 112233 654321 987654321 abc123 abc12345 abcd1234 abcdefg1
iloveyou iloveyou1 welcome welcome1 welcome123 admin admin1 admin123 admin1234 admin@123 administrator letmein letmein1 monkey monkey123 dragon dragon123 master master123
sunshine sunshine1 princess princess1 football football1 baseball cricket cricket123 india india123 india@123 bharat123 delhi123 delhi@123 guidance guidance123 guidance@123
guidanceshiksha shiksha123 college123 student student123 student@123 teacher123 test1234 test@123 testing123 changeme changeme1 default123 temp1234 secret123 hello123 hello@123
login123 login1234 user1234 user@123 root1234 pass@123 pass@1234 pass@word1 samsung123 google123 whatsapp123 krishna123 shiva123 ganesh123 ramram123 jaishreeram jaimatadi
nothing123 asdfghjkl asdfgh123 zxcvbnm123 1q2w3e4r 1q2w3e4r5t 1qaz2wsx qazwsx123 q1w2e3r4 aa123456 a1234567 a12345678 abcd@1234 abc@1234 abc@123 admin@1234 password@123 password@1`.split(/\s+/));

export type PasswordOpts = { min?: number; max?: number; /** account identifiers (email, name, mobile) the password must not contain */ context?: (string | null | undefined)[] };

export function passwordProblem(pw: string, opts: PasswordOpts = {}): string | null {
  const min = opts.min ?? 8;
  if (pw.length < min) return `Password must be at least ${min} characters`;
  if (pw.length > (opts.max ?? 128)) return "Password is too long";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Password must contain letters and numbers";
  const low = pw.toLowerCase();
  if (COMMON.has(low) || COMMON.has(low.replace(/[^a-z0-9]/g, "")) || /^(.)\1+$/.test(pw)) return "That password is too common. Choose a less guessable one";
  for (const c of opts.context ?? []) {
    const t = (c ?? "").toLowerCase().split("@")[0].trim();
    if (t.length >= 4 && low.includes(t)) return "Password must not contain your name, email or mobile number";
  }
  return null;
}

export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong"; hint: string };

/** Client-side hint (not a security control). */
export function passwordStrength(pw: string, opts: PasswordOpts = {}): Strength {
  if (!pw) return { score: 0, label: "Too weak", hint: "Use 10+ characters with letters, numbers and a symbol." };
  const problem = passwordProblem(pw, opts);
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  if (problem) s = Math.min(s, 1);
  const score = Math.min(4, s) as 0 | 1 | 2 | 3 | 4;
  const label = (["Too weak", "Weak", "Fair", "Good", "Strong"] as const)[score];
  return { score, label, hint: problem ?? (score >= 3 ? "Looks good." : "Add length, upper-case letters and a symbol to make it stronger.") };
}
