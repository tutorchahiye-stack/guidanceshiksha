import { z } from "zod";
import type { countdowns } from "../db/schema";

const optText = (n: number) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(n).nullable().optional());
const optDate = z.preprocess((v) => (v === "" || v === undefined ? undefined : v), z.union([z.null(), z.coerce.date()]).optional());
/** Internal path (/registration) or full https link. */
const link = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.string().trim().max(500).refine((v) => v.startsWith("/") || /^https?:\/\//i.test(v), "Use a page path like /registration or a full https:// link").nullable().optional(),
);

export const countdownBase = z.object({
  label: z.string().trim().min(2, "Give the countdown a label").max(160),
  subtitle: optText(300),
  targetAt: z.coerce.date(),
  linkUrl: link,
  ctaLabel: optText(40),
  placement: z.enum(["home_strip", "banner", "page"]),
  pagePath: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(200).regex(/^\//, "Page path must start with /").nullable().optional()),
  priority: z.number().int().min(0).max(1000),
  tone: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.enum(["default", "urgent", "success", "dark"]).nullable().optional()),
  active: z.boolean(),
  startsAt: optDate,
  endsAt: optDate,
});
const windowOk = (v: { startsAt?: Date | null; endsAt?: Date | null }) => !v.startsAt || !v.endsAt || v.startsAt < v.endsAt;
const windowMsg = { message: "The end time must be after the start time", path: ["endsAt"] };
export const countdownCreateSchema = countdownBase.extend({ shared: z.boolean().optional() }).refine(windowOk, windowMsg);
export const countdownPatchSchema = countdownBase.partial().refine(windowOk, windowMsg);

type Row = typeof countdowns.$inferSelect;
export type CountdownStatus = "live" | "scheduled" | "ended" | "off" | "past";

export function countdownStatus(r: Pick<Row, "active" | "startsAt" | "endsAt" | "targetAt">, now = Date.now()): CountdownStatus {
  if (!r.active) return "off";
  if (r.startsAt && r.startsAt.getTime() > now) return "scheduled";
  if (r.endsAt && r.endsAt.getTime() < now) return "ended";
  if (r.targetAt.getTime() < now) return "past";
  return "live";
}

export const countdownDto = (r: Row) => ({
  id: r.id, siteId: r.siteId, shared: r.siteId === null, label: r.label, subtitle: r.subtitle, targetAt: r.targetAt.toISOString(), linkUrl: r.linkUrl, ctaLabel: r.ctaLabel,
  placement: r.placement, pagePath: r.pagePath, priority: r.priority, tone: r.tone, active: r.active, startsAt: r.startsAt?.toISOString() ?? null, endsAt: r.endsAt?.toISOString() ?? null,
  status: countdownStatus(r), updatedAt: r.updatedAt.toISOString(),
});

type Input = Partial<z.output<typeof countdownBase>>;
/** Only the columns that were sent (undefined = untouched). */
export function countdownFields(d: Input): Partial<typeof countdowns.$inferInsert> {
  const o: Record<string, unknown> = {};
  const set = (k: string, v: unknown) => { if (v !== undefined) o[k] = v; };
  set("label", d.label); set("subtitle", d.subtitle); set("targetAt", d.targetAt); set("linkUrl", d.linkUrl); set("ctaLabel", d.ctaLabel); set("placement", d.placement);
  set("pagePath", d.placement && d.placement !== "page" ? null : d.pagePath); set("priority", d.priority); set("tone", d.tone); set("active", d.active); set("startsAt", d.startsAt); set("endsAt", d.endsAt);
  return o as Partial<typeof countdowns.$inferInsert>;
}
