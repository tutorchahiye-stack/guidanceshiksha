import "server-only";
/** Email provider: Resend (RESEND_API_KEY) or console/outbox mock. Use `getEmailProvider().send(...)`. */
import { env, isProd } from "../env";

export type EmailAttachment = { filename: string; content: Buffer; contentType?: string };
export type EmailMessage = { to: string | string[]; subject: string; html?: string; text?: string; attachments?: EmailAttachment[]; replyTo?: string };
export type EmailResult = { id: string; provider: string };

export interface EmailProvider {
  readonly name: string;
  send(msg: EmailMessage): Promise<EmailResult>;
}

/** Dev/test: sent messages are kept here so scripts/tests can read them. */
export const emailOutbox: EmailMessage[] = [];

class ConsoleEmail implements EmailProvider {
  readonly name = "console";
  async send(msg: EmailMessage): Promise<EmailResult> {
    emailOutbox.push(msg);
    if (emailOutbox.length > 50) emailOutbox.shift();
    console.log(`[email:mock] to=${[msg.to].flat().join(",")} subject="${msg.subject}"${msg.attachments?.length ? ` attachments=${msg.attachments.length}` : ""}`);
    return { id: `mock_${Date.now()}`, provider: this.name };
  }
}

class ResendEmail implements EmailProvider {
  readonly name = "resend";
  constructor(private readonly apiKey: string) {}
  async send(msg: EmailMessage): Promise<EmailResult> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.emailFrom,
        to: [msg.to].flat(),
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        reply_to: msg.replyTo,
        attachments: msg.attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })),
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok || !json.id) throw new Error(`Resend error ${res.status}: ${json.message ?? "unknown"}`);
    return { id: json.id, provider: this.name };
  }
}

let instance: EmailProvider | undefined;
export function getEmailProvider(): EmailProvider {
  if (!instance) {
    const key = env.resendApiKey;
    if (key) instance = new ResendEmail(key);
    else {
      if (isProd()) console.warn("[email] RESEND_API_KEY not set in production: emails are only logged");
      instance = new ConsoleEmail();
    }
  }
  return instance;
}
