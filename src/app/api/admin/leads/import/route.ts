import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { audit, route } from "../../_lib/deps";
import { parseCsv } from "../../_lib/csvparse";
import { resolveWriteSite } from "../../_lib/util";
import { db } from "@/server/db";
import { leads } from "@/server/db/schema";
import { normalizeMobile } from "@/server/auth/student";
import { createLead } from "@/server/services/leads";

const MAX_ROWS = 2000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * CSV import. Columns (flexible header names): name, mobile (or phone), email, city, course, source, message, utm source/medium/campaign.
 * `dryRun: true` validates and reports valid / invalid / duplicate counts without writing.
 * Duplicates (same mobile on the site within 30 days) are imported with status "duplicate", like website leads.
 */
export const POST = route(
  { auth: "admin", permission: { feature: "leads", action: "create" }, body: z.object({ siteKey: z.string().max(32), csv: z.string().min(5).max(2_000_000), dryRun: z.boolean().default(true) }) },
  async ({ body, admin, ip, requestId }) => {
    const w = await resolveWriteSite(admin, "leads", "create", body.siteKey, false);
    const rows = parseCsv(body.csv);
    if (rows.length > MAX_ROWS) return { error: `Too many rows (max ${MAX_ROWS} per import)`, total: rows.length, valid: 0, invalid: [], duplicates: 0, imported: 0, dryRun: body.dryRun };
    const pick = (r: Record<string, string>, ...ks: string[]) => { for (const k of ks) if (r[k]) return r[k]; return ""; };
    const parsed = rows.map((r, i) => {
      const mobile = normalizeMobile(pick(r, "mobile", "phone", "mobileNumber", "contact"));
      const name = pick(r, "name", "fullName", "candidateName");
      const email = pick(r, "email", "emailId");
      const problems: string[] = [];
      if (name.length < 2) problems.push("name missing");
      if (!mobile) problems.push("invalid mobile");
      if (email && !EMAIL.test(email)) problems.push("invalid email");
      const utm: Record<string, string> = {};
      if (pick(r, "utmSource")) utm.utm_source = pick(r, "utmSource");
      if (pick(r, "utmMedium")) utm.utm_medium = pick(r, "utmMedium");
      if (pick(r, "utmCampaign")) utm.utm_campaign = pick(r, "utmCampaign");
      return { line: i + 2, name, mobile, email, city: pick(r, "city"), course: pick(r, "course"), source: pick(r, "source") || "import", message: pick(r, "message", "notes"), utm, problems };
    });
    const good = parsed.filter((p) => !p.problems.length);
    const seen = new Set<string>();
    let inFile = 0;
    for (const g of good) { if (seen.has(g.mobile!)) inFile++; seen.add(g.mobile!); }
    const existing = good.length ? await db.select({ m: leads.mobile }).from(leads).where(and(eq(leads.siteId, w.id!), isNull(leads.deletedAt), inArray(leads.mobile, [...seen]))) : [];
    const report = {
      total: parsed.length, valid: good.length, duplicates: inFile + new Set(existing.map((e) => e.m)).size,
      invalid: parsed.filter((p) => p.problems.length).slice(0, 50).map((p) => ({ line: p.line, name: p.name, mobile: p.mobile ?? "", problems: p.problems })),
      sample: good.slice(0, 5).map((g) => ({ name: g.name, mobile: g.mobile, course: g.course, source: g.source })),
    };
    if (body.dryRun) return { ...report, imported: 0, dryRun: true };
    let imported = 0;
    for (const g of good) {
      await createLead({ siteId: w.id!, name: g.name, mobile: g.mobile!, email: g.email || null, city: g.city || null, course: g.course || null, message: g.message || null, source: g.source.slice(0, 40), utm: g.utm, consent: true });
      imported++;
    }
    await audit({ admin, ip, requestId }, { action: "lead.import", entity: "lead", siteId: w.id!, after: { imported, invalid: report.invalid.length, duplicates: report.duplicates } });
    return { ...report, imported, dryRun: false };
  },
);
