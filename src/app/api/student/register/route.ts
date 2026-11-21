import { z } from "zod";
import { ApiResult, route } from "@/server/api";
import { registerStudent } from "@/server/auth/student";
import { GENDERS } from "@/components/portal/constants";

const today = () => new Date().toISOString().slice(0, 10);

const body = z.object({
  name: z.string().trim().min(2, "Enter the candidate name").max(80),
  father: z.string().trim().min(2, "Enter the father name").max(80),
  mother: z.string().trim().min(2, "Enter the mother name").max(80),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth").refine((d) => d >= "1960-01-01" && d <= today(), "Enter a valid date of birth"),
  gender: z.string().refine((g) => GENDERS.includes(g), "Select a gender"),
  mobile: z.string().regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number"),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email id")).pipe(z.string().max(120)),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

/** Step 1 of sign-up: creates the (unverified) candidate and sends the mobile OTP. `devOtp` is present only with the mock SMS provider outside production. */
export const POST = route({ body, rateLimit: { key: "student-register", limit: 20, windowSec: 3600 } }, async ({ body: b, site, ip }) => {
  const r = await registerStudent({
    name: b.name, mobile: b.mobile, email: b.email, password: b.password, siteId: site.id,
    profile: { father: b.father, mother: b.mother, dob: b.dob, gender: b.gender },
  }, ip);
  return new ApiResult({ mobile: b.mobile, resendInSec: 30, expiresInSec: 600, ...(r.devCode ? { devOtp: r.devCode } : {}) });
});
