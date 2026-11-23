import "server-only";
/**
 * SMS / OTP provider. MSG91 (flow API) when MSG91_AUTH_KEY + MSG91_OTP_TEMPLATE_ID are set, else console mock
 * (OTP printed to the server log; `devOtpEcho()` tells callers they may return the code in dev only).
 */
import { env, isProd } from "../env";

export interface SmsProvider {
  readonly name: string;
  /** Deliver a one-time code to a 10-digit Indian mobile number (no country code). */
  sendOtp(mobile: string, code: string): Promise<void>;
  sendText(mobile: string, text: string): Promise<void>;
}

/** Dev/test: last OTPs per mobile, to let scripts read them. */
export const smsOutbox: { mobile: string; text: string }[] = [];

class ConsoleSms implements SmsProvider {
  readonly name = "console";
  async sendOtp(mobile: string, code: string) {
    smsOutbox.push({ mobile, text: `OTP ${code}` });
    console.log(`[sms:mock] OTP for ${mobile}: ${code}`);
  }
  async sendText(mobile: string, text: string) {
    smsOutbox.push({ mobile, text });
    console.log(`[sms:mock] to ${mobile}: ${text}`);
  }
}

class Msg91Sms implements SmsProvider {
  readonly name = "msg91";
  constructor(private readonly authKey: string, private readonly templateId: string) {}
  async sendOtp(mobile: string, code: string) {
    const res = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: { authkey: this.authKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ template_id: this.templateId, short_url: "0", recipients: [{ mobiles: `91${mobile}`, otp: code }] }),
    });
    if (!res.ok) throw new Error(`MSG91 error ${res.status}`);
  }
  async sendText(): Promise<void> {
    throw new Error("MSG91 free-text SMS needs a DLT-approved template; use sendOtp or add a template-specific method");
  }
}

let instance: SmsProvider | undefined;
export function getSmsProvider(): SmsProvider {
  if (!instance) {
    const k = env.msg91AuthKey, t = env.msg91TemplateId;
    if (k && t) instance = new Msg91Sms(k, t);
    else {
      if (isProd()) console.warn("[sms] MSG91 not configured in production: OTPs are only logged and CANNOT reach users");
      instance = new ConsoleSms();
    }
  }
  return instance;
}

/** True when the OTP may be echoed in the API response (mock provider AND not production). */
export const devOtpEcho = (): boolean => !isProd() && getSmsProvider().name === "console";
