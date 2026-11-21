import { route } from "@/server/api";
import { leadBody, submitPublicLead } from "@/server/content/leads";

/** Public enquiry capture (every website form). Always answers `{ ok: true, data: { received: true } }` for accepted/duplicate/honeypot posts. */
export const POST = route(
  { body: leadBody, rateLimit: { key: "lead", limit: 10, windowSec: 600 } },
  async ({ body, site, ip }) => {
    await submitPublicLead(site, body, ip);
    return { received: true };
  },
);
