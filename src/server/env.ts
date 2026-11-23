import "server-only";
/**
 * Central, typed access to environment variables. Read lazily (functions/getters) so scripts can load .env first.
 * Never log values from here. See .env.example for the full list.
 */
export const isProd = (): boolean => process.env.NODE_ENV === "production";

const str = (k: string): string | undefined => {
  const v = process.env[k];
  return v && v.trim() ? v.trim() : undefined;
};

export const env = {
  /** Pooled Postgres URL (Supabase transaction pooler, port 6543). Unset = local PGlite. */
  get databaseUrl() { return str("DATABASE_URL"); },
  /** Direct (non-pooled) URL, used only by migrations. Falls back to DATABASE_URL. */
  get directUrl() { return str("DIRECT_URL") ?? str("DATABASE_URL"); },
  get pgliteDir() { return str("PGLITE_DIR") ?? ".data/pglite"; },
  get authSecret() { return str("AUTH_SECRET"); },
  get adminEmail() { return str("ADMIN_EMAIL"); },
  get adminPassword() { return str("ADMIN_PASSWORD"); },
  get appUrl() { return str("NEXT_PUBLIC_APP_URL"); },
  get allowedOrigins() { return (str("ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean); },
  get defaultSite() { return str("DEFAULT_SITE") ?? "guidance"; },
  get supabaseUrl() { return str("SUPABASE_URL"); },
  get supabaseServiceRoleKey() { return str("SUPABASE_SERVICE_ROLE_KEY"); },
  get storageDocumentsBucket() { return str("STORAGE_BUCKET_DOCUMENTS") ?? "documents"; },
  get storagePublicBucket() { return str("STORAGE_BUCKET_PUBLIC") ?? "public-assets"; },
  get uploadsDir() { return str("UPLOADS_DIR") ?? ".data/uploads"; },
  get resendApiKey() { return str("RESEND_API_KEY"); },
  get emailFrom() { return str("EMAIL_FROM") ?? "Admissions <no-reply@example.com>"; },
  get msg91AuthKey() { return str("MSG91_AUTH_KEY"); },
  get msg91TemplateId() { return str("MSG91_OTP_TEMPLATE_ID"); },
  get razorpayKeyId() { return str("RAZORPAY_KEY_ID"); },
  get razorpayKeySecret() { return str("RAZORPAY_KEY_SECRET"); },
  get razorpayWebhookSecret() { return str("RAZORPAY_WEBHOOK_SECRET"); },
  get allowMockPayments() { return str("PAYMENTS_ALLOW_MOCK") === "1"; },
  get cronSecret() { return str("CRON_SECRET"); },
};

const DEV_SECRET = "dev-only-insecure-secret-change-me-0123456789abcdef";

/** HMAC/JWT secret. Mandatory (>=32 chars) in production; a fixed dev secret otherwise. */
export function getAuthSecret(): string {
  const s = env.authSecret;
  if (s) {
    if (s.length < 32 && isProd()) throw new Error("AUTH_SECRET must be at least 32 characters");
    return s;
  }
  if (isProd()) throw new Error("AUTH_SECRET is required in production");
  return DEV_SECRET;
}
